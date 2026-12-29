import { type InputEvent, type KeyboardEvent, memo, type ReactNode, useMemo } from 'react';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import {
  type CellComponent,
  type CellProps,
  type Column,
  createTextColumn,
  DynamicDataSheetGrid,
  keyColumn,
} from 'react-datasheet-grid';

import type { Category, LedgerEntry } from '@/entities/ledgers';
import type { MemberRef } from '@/entities/members';

import { formatNumber } from '@/shared/lib/format-money';
import { useElementHeight } from '@/shared/lib/hooks/use-element-height';
import { toIsoDate } from '@/shared/lib/iso-date';
import {
  RowErrorsContext,
  useStableRowErrors,
  withErrorTooltip,
} from '@/shared/ui/data-grid/cell-error';
import { areCellPropsEqual } from '@/shared/ui/data-grid/cell-props-equal';
import { RowNumber } from '@/shared/ui/data-grid/row-number';
import { createSelectColumn, type SelectOption } from '@/shared/ui/data-grid/select-column';

import { findMembersByName } from '../lib/find-members-by-name';
import { formatIsoDay, parseDayInPeriod } from '../lib/parse-day';
import { type DraftRow, isRowEmpty } from '../model/draft-row';
import { getRowErrors, type RowErrors } from '../model/schema';

import { MemberCell } from './member-cell';

import 'react-datasheet-grid/dist/style.css';
import '@/shared/ui/data-grid/data-grid.css';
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
  /** Members the server refused, by row id; shown until the row's member changes. */
  rejectedMembers: ReadonlyMap<string, RejectedMember>;
};

export type RejectedMember = { memberUuid: string; message: string };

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
  member: entry.member ?? null,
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

const createMemberColumn = (queryClient: QueryClient) => {
  const column: Partial<Column<GridRow, unknown, MemberRef | null>> = {
    ...withErrorTooltip<GridRow, unknown>({ component: MemberCell }, 'member'),
    disableKeys: true,
    keepFocus: true,
    deleteValue: ({ rowData }) => ({ ...rowData, member: null }),
    copyValue: ({ rowData }) => rowData.member?.fullName ?? null,
    prePasteValues: (names: (string | undefined)[]) => findMembersByName(queryClient, names),
    pasteValue: ({ rowData, value }) => ({ ...rowData, member: value }),
    isCellEmpty: ({ rowData }) => !rowData.member,
  };
  return column;
};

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
  if (rowData.isLatest) return 'Gần nhất';

  return <RowNumber rowId={rowData.id} rowNumber={rowIndex - columnData.offset + 1} />;
}, areCellPropsEqual);

export function EntriesGrid({
  rows,
  onChange,
  categories,
  openDate,
  closeDate,
  latestEntry,
  checkedRowIds,
  rejectedMembers,
}: EntriesGridProps) {
  const queryClient = useQueryClient();
  const value = useMemo<GridRow[]>(
    () => (latestEntry ? [toLatestRow(latestEntry), ...rows] : rows),
    [latestEntry, rows],
  );

  // Errors of checked, filled rows; re-evaluated on every edit so fixes show at once.
  const rowErrors = useMemo(() => {
    const result = new Map<string, RowErrors>();
    for (const row of rows) {
      if (isRowEmpty(row)) continue;
      const errors = checkedRowIds.has(row.id) ? getRowErrors(row) : {};
      const rejected = rejectedMembers.get(row.id);
      if (rejected && rejected.memberUuid === row.member?.uuid) errors.member = rejected.message;
      if (Object.keys(errors).length > 0) result.set(row.id, errors);
    }
    return result;
  }, [rows, checkedRowIds, rejectedMembers]);

  const stableRowErrors = useStableRowErrors(rowErrors);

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

    const withCellState = <ColumnData, PasteValue>(
      column: Partial<Column<GridRow, ColumnData, PasteValue>>,
      field: keyof DraftRow,
      sizing: Pick<Column, 'basis' | 'grow' | 'minWidth'>,
      title: ReactNode,
    ): Partial<Column<GridRow, ColumnData, PasteValue>> => ({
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

    const member = withCellState(
      createMemberColumn(queryClient),
      'member',
      { basis: 200, grow: 1, minWidth: 190 },
      <span>
        Thành viên <span className="text-muted-foreground font-normal">· tùy chọn</span>
      </span>,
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

    return [date, category, tag, description, member, inflow, outflow];
  }, [categories, dateColumn, queryClient]);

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
            className="data-grid entries-grid"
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
