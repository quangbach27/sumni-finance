import {
  type InputEvent,
  type KeyboardEvent,
  memo,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from 'react';

import { TriangleAlertIcon } from 'lucide-react';
import {
  type CellComponent,
  type CellProps,
  type Column,
  createTextColumn,
  DynamicDataSheetGrid,
  keyColumn,
} from 'react-datasheet-grid';

import type { Category, LedgerEntry } from '@/entities/ledgers';

import { formatNumber } from '@/shared/lib/format-money';
import { useElementHeight } from '@/shared/lib/hooks/use-element-height';
import { toIsoDate } from '@/shared/lib/iso-date';

import { formatIsoDay, parseDayInPeriod } from '../lib/parse-day';
import { type DraftRow, isRowEmpty } from '../model/draft-row';
import { getRowErrors, type RowErrors } from '../model/schema';

import { areRowErrorsEqual, RowErrorsContext, withErrorTooltip } from './cell-error';
import { areCellPropsEqual } from './cell-props-equal';
import { createSelectColumn, type SelectOption } from './select-column';

import 'react-datasheet-grid/dist/style.css';
import './entries-grid.css';

type GridRow = DraftRow & { isLatest?: boolean };

type EntriesGridProps = {
  rows: DraftRow[];
  onChange: (rows: DraftRow[]) => void;
  categories: Category[];
  openDate: Date;
  closeDate: Date;
  /** Shown read-only above the rows, for context. */
  latestEntry?: LedgerEntry;
  /** Rows the user tried to save; only these show their errors. */
  checkedRowIds: ReadonlySet<string>;
};

const ROW_HEIGHT = 36;
const HEADER_ROW_HEIGHT = 48;
const MIN_HEIGHT = 200;

const toLatestRow = (entry: LedgerEntry): GridRow => ({
  id: `latest-${entry.uuid}`,
  isLatest: true,
  occurredAt: toIsoDate(entry.occurredAt),
  categoryUuid: entry.category?.uuid ?? null,
  tagUuid: entry.tag?.uuid ?? null,
  description: entry.description,
  inflow: entry.direction === 'inflow' ? entry.amount : null,
  outflow: entry.direction === 'outflow' ? entry.amount : null,
});

const parseAmount = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : null;
};

const formatAmount = (value: number | null) => (value ? formatNumber(value) : '');

const baseAmountColumn = createTextColumn<number | null>({
  alignRight: true,
  continuousUpdates: false,
  parseUserInput: parseAmount,
  parsePastedValue: parseAmount,
  formatBlurredInput: formatAmount,
  formatInputOnFocus: formatAmount,
  formatForCopy: (value) => (value ? String(value) : ''),
});
const BaseAmountCell = baseAmountColumn.component as CellComponent<number | null, unknown>;

/** Re-groups the digits with dots as the user types (1000000 -> 1.000.000), keeping the caret. */
const groupAmountWhileTyping = (event: InputEvent<HTMLDivElement>) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  const digits = input.value.replace(/\D/g, '');
  const grouped = digits ? formatNumber(Number(digits)) : '';
  if (grouped === input.value) return;

  const caret = input.selectionStart ?? input.value.length;
  const digitsBeforeCaret = input.value.slice(0, caret).replace(/\D/g, '').length;
  input.value = grouped;

  let position = 0;
  for (let seen = 0; position < grouped.length && seen < digitsBeforeCaret; position++) {
    if (/\d/.test(grouped[position])) seen++;
  }
  input.setSelectionRange(position, position);
};

// The grid's text input is uncontrolled, so it is reformatted from the wrapper's input event.
const AmountCell = memo(function AmountCell(props: CellProps<number | null, unknown>) {
  return (
    <div className="flex size-full min-w-0 items-center" onInput={groupAmountWhileTyping}>
      <BaseAmountCell {...props} />
    </div>
  );
});

const amountColumn = { ...baseAmountColumn, component: AmountCell };

// Built once so cell components keep a stable identity (no remount on re-validation).
const descriptionColumn = withErrorTooltip(
  keyColumn<GridRow, 'description'>('description', createTextColumn()),
  'description',
);
const inflowColumn = withErrorTooltip(
  keyColumn<GridRow, 'inflow'>('inflow', amountColumn),
  'inflow',
);
const outflowColumn = withErrorTooltip(
  keyColumn<GridRow, 'outflow'>('outflow', amountColumn),
  'outflow',
);

function AmountTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <span className="flex w-full flex-col items-end leading-tight">
      <span>{title}</span>
      <span className="text-muted-foreground text-xs font-normal">{hint}</span>
    </span>
  );
}

type GutterData = { offset: number };

const Gutter = memo(function Gutter({
  rowData,
  rowIndex,
  columnData,
}: CellProps<GridRow, GutterData>) {
  const hasErrors = useContext(RowErrorsContext).has(rowData.id);
  if (rowData.isLatest) return 'Gần nhất';

  const rowNumber = rowIndex - columnData.offset + 1;
  if (!hasErrors) return rowNumber;

  // Messages are shown on the invalid cells themselves.
  return (
    <span
      aria-label={`Dòng ${rowNumber} có lỗi`}
      className="text-destructive flex items-center gap-1 font-medium"
    >
      <TriangleAlertIcon className="size-3.5" aria-hidden />
      {rowNumber}
    </span>
  );
}, areCellPropsEqual);

export function EntriesGrid({
  rows,
  onChange,
  categories,
  openDate,
  closeDate,
  latestEntry,
  checkedRowIds,
}: EntriesGridProps) {
  const value = useMemo<GridRow[]>(
    () => (latestEntry ? [toLatestRow(latestEntry), ...rows] : rows),
    [latestEntry, rows],
  );

  // Errors of checked, filled rows; re-evaluated on every edit so fixes show at once.
  const rowErrors = useMemo(() => {
    const result = new Map<string, RowErrors>();
    for (const row of rows) {
      if (!checkedRowIds.has(row.id) || isRowEmpty(row)) continue;
      const errors = getRowErrors(row);
      if (Object.keys(errors).length > 0) result.set(row.id, errors);
    }
    return result;
  }, [rows, checkedRowIds]);

  // Every edit builds a new map; keep the previous one while the errors are the same, so the
  // context does not re-render every cell on each keystroke.
  const [stableRowErrors, setStableRowErrors] = useState(rowErrors);
  if (stableRowErrors !== rowErrors && !areRowErrorsEqual(stableRowErrors, rowErrors)) {
    setStableRowErrors(rowErrors);
  }

  const dateColumn = useMemo(
    () =>
      withErrorTooltip(
        keyColumn<GridRow, 'occurredAt'>(
          'occurredAt',
          createTextColumn<string | null>({
            placeholder: `ngày/${closeDate.getMonth() + 1}`,
            continuousUpdates: false,
            parseUserInput: (input) => parseDayInPeriod(input, openDate, closeDate),
            parsePastedValue: (input) => parseDayInPeriod(input, openDate, closeDate),
            formatBlurredInput: formatIsoDay,
            formatInputOnFocus: formatIsoDay,
            formatForCopy: formatIsoDay,
          }),
        ),
        'occurredAt',
      ),
    [openDate, closeDate],
  );

  const columns = useMemo(() => {
    const categoryOptions: SelectOption[] = categories.map((category) => ({
      value: category.uuid,
      label: category.name,
    }));
    const tagOptionsByCategory = new Map<string, SelectOption[]>(
      categories.map((category) => [
        category.uuid,
        category.subCategories.map((tag) => ({ value: tag.uuid, label: tag.name })),
      ]),
    );

    const withCellState = (
      column: Column<GridRow>,
      field: keyof DraftRow,
      sizing: Pick<Column, 'basis' | 'grow' | 'minWidth'>,
      title: ReactNode,
    ): Column<GridRow> => ({
      ...column,
      ...sizing,
      id: field,
      title,
      disabled: ({ rowData }) => Boolean(rowData.isLatest),
      cellClassName:
        field === 'inflow'
          ? 'entries-grid-inflow'
          : field === 'outflow'
            ? 'entries-grid-outflow'
            : undefined,
    });

    const date = withCellState(
      dateColumn,
      'occurredAt',
      { basis: 150, grow: 0, minWidth: 80 },
      'Ngày',
    );

    const category = withCellState(
      withErrorTooltip(
        createSelectColumn<GridRow>({
          searchPlaceholder: 'Tìm danh mục...',
          getOptions: () => categoryOptions,
          getValue: (row) => row.categoryUuid,
          // A tag belongs to one category, so changing the category drops it.
          setValue: (row, uuid) =>
            uuid === row.categoryUuid ? row : { ...row, categoryUuid: uuid, tagUuid: null },
        }),
        'categoryUuid',
      ),
      'categoryUuid',
      { basis: 220, grow: 1, minWidth: 160 },
      'Danh mục',
    );

    const tag = withCellState(
      withErrorTooltip(
        createSelectColumn<GridRow>({
          searchPlaceholder: 'Tìm thẻ...',
          getOptions: (row) =>
            (row.categoryUuid && tagOptionsByCategory.get(row.categoryUuid)) || [],
          getValue: (row) => row.tagUuid,
          setValue: (row, uuid) => ({ ...row, tagUuid: uuid }),
        }),
        'tagUuid',
      ),
      'tagUuid',
      { basis: 180, grow: 1, minWidth: 140 },
      'Thẻ',
    );

    const description = withCellState(
      descriptionColumn,
      'description',
      { basis: 400, grow: 2, minWidth: 220 },
      'Diễn giải',
    );

    const amountSizing = { basis: 190, grow: 0, minWidth: 120 };
    const inflow = withCellState(
      inflowColumn,
      'inflow',
      amountSizing,
      <AmountTitle title="Nợ" hint="Thu vào" />,
    );
    const outflow = withCellState(
      outflowColumn,
      'outflow',
      amountSizing,
      <AmountTitle title="Có" hint="Chi ra" />,
    );

    return [date, category, tag, description, inflow, outflow];
  }, [categories, dateColumn]);

  const gutterColumn = useMemo(
    () => ({
      title: '#',
      basis: 72,
      component: Gutter,
      columnData: { offset: latestEntry ? 1 : 0 } satisfies GutterData,
    }),
    [latestEntry],
  );

  // Drop the read-only "Gần nhất" row before handing rows back to the draft. Draft rows never
  // carry `isLatest`, so they are passed as they are: untouched rows keep their identity and
  // their memoized cells skip re-rendering.
  const handleChange = (next: GridRow[]) => onChange(next.filter((row) => !row.isLatest));

  // The grid takes all the free height of its slot and scrolls inside it.
  const [slotRef, slotHeight] = useElementHeight<HTMLDivElement>();

  // While typing in a cell, Enter moves right like Tab (the grid would move down).
  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    const isPlainEnter =
      event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (!isPlainEnter || !(event.target instanceof Element) || !event.target.closest('.dsg-input'))
      return;

    event.stopPropagation();
    event.preventDefault();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  };

  return (
    <div ref={slotRef} onKeyDownCapture={handleKeyDownCapture} className="min-h-0 flex-1">
      {/* The grid schedules a debounced setState during render, which warns if that render
          never commits (e.g. the navigation transition is restarted). Mounting it only once
          the slot is measured keeps it out of the transition, so its first render commits. */}
      {slotHeight > 0 && (
        <RowErrorsContext.Provider value={stableRowErrors}>
          <DynamicDataSheetGrid<GridRow>
            className="entries-grid"
            value={value}
            onChange={handleChange}
            columns={columns}
            gutterColumn={gutterColumn}
            rowKey="id"
            lockRows
            disableContextMenu
            rowHeight={ROW_HEIGHT}
            headerRowHeight={HEADER_ROW_HEIGHT}
            height={Math.max(slotHeight, MIN_HEIGHT)}
            rowClassName={({ rowData }) => (rowData.isLatest ? 'entries-grid-latest' : undefined)}
          />
        </RowErrorsContext.Provider>
      )}
    </div>
  );
}
