import {
  memo,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CellProps,
  type Column,
  createTextColumn,
  type DataSheetGridRef,
  DynamicDataSheetGrid,
  keyColumn,
} from 'react-datasheet-grid';

import { memberGroupQueries, type MemberGroupType } from '@/entities/members';

import {
  RowErrorsContext,
  useStableRowErrors,
  withErrorTooltip,
} from '@/shared/ui/data-grid/cell-error';
import { areCellPropsEqual } from '@/shared/ui/data-grid/cell-props-equal';
import { RowNumber } from '@/shared/ui/data-grid/row-number';
import type { SelectColumnOptions } from '@/shared/ui/data-grid/select-cell';
import { createSelectColumn, type SelectOption } from '@/shared/ui/data-grid/select-column';

import { matchGroup } from '../lib/match-group';
import { createEmptyMemberRow, getRowProblem, type MemberRow } from '../model/schema';

import 'react-datasheet-grid/dist/style.css';
import '@/shared/ui/data-grid/data-grid.css';

export type MembersGridHandle = {
  focusRow: (index: number) => void;
  /** Leaves the grid. It listens for keys on the whole document while a cell is active. */
  deactivate: () => void;
  /** Whether the latest Esc press was used to stop editing a cell. */
  tookEscape: () => boolean;
};

type MembersGridProps = {
  ref?: Ref<MembersGridHandle>;
  rows: MemberRow[];
  onChange: (rows: MemberRow[]) => void;
};

const ROW_HEIGHT = 40;
const MAX_HEIGHT = 400;

const GROUP_TYPE_LABELS: Record<MemberGroupType, string> = {
  campus: 'Cơ sở',
  department: 'Phòng ban',
};

/** Collapses whitespace, and unquotes a cell whose own quotes were doubled by the spreadsheet. */
const cleanCell = (value: string) => {
  const text = value.replace(/\s+/g, ' ').trim();
  return /^"(?:[^"]|"")*""(?:[^"]|"")*"$/.test(text)
    ? text.slice(1, -1).replaceAll('""', '"')
    : text;
};

// Pasted rows can have fewer cells than the first one.
const fillMissingCells = (values: (string | undefined)[]) => values.map((value) => value ?? '');

const textColumn = {
  ...createTextColumn<string>({
    deletedValue: '',
    // Not trimmed: the value is saved on every key press.
    parseUserInput: (value) => value,
    parsePastedValue: cleanCell,
  }),
  prePasteValues: fillMissingCells,
  isCellEmpty: ({ rowData }: { rowData: string }) => !rowData,
};

const Gutter = memo(function Gutter({ rowData, rowIndex }: CellProps<MemberRow, unknown>) {
  return <RowNumber rowId={rowData.id} rowNumber={rowIndex + 1} />;
}, areCellPropsEqual);

// Outside the component, like everything the grid gets, so its memoized cells stay valid.
const nameColumns: Partial<Column<MemberRow>>[] = [
  {
    ...withErrorTooltip(keyColumn<MemberRow, 'fullName'>('fullName', textColumn), 'fullName'),
    title: 'Họ và tên',
    basis: 240,
    minWidth: 115,
  },
  {
    ...keyColumn<MemberRow, 'nickname'>('nickname', textColumn),
    title: 'Tên hay gọi',
    basis: 170,
    minWidth: 85,
  },
];

const gutterColumn = { title: '#', basis: 44, component: Gutter };

const duplicateRow = ({ rowData }: { rowData: MemberRow }) => ({
  ...rowData,
  id: crypto.randomUUID(),
});

export function MembersGrid({ ref, rows, onChange }: MembersGridProps) {
  const queryClient = useQueryClient();
  const { data: groups, isError } = useQuery(memberGroupQueries.list());

  const gridRef = useRef<DataSheetGridRef>(null);
  const isEditingRef = useRef(false);
  const tookEscapeRef = useRef(false);

  useImperativeHandle(ref, () => ({
    focusRow: (index) => gridRef.current?.setActiveCell({ col: 0, row: index }),
    deactivate: () => gridRef.current?.setActiveCell(null),
    tookEscape: () => tookEscapeRef.current,
  }));

  // Capture: runs before both the grid and the dialog react to the key.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') tookEscapeRef.current = isEditingRef.current;
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  // So that a list can be pasted right after opening.
  useEffect(() => gridRef.current?.setActiveCell({ col: 0, row: 0 }), []);

  // A new array makes the grid re-render every cell.
  const columns = useMemo(() => {
    const options: SelectOption[] = (groups ?? []).map((group) => ({
      value: group.uuid,
      label: group.displayName,
      description: GROUP_TYPE_LABELS[group.groupType],
    }));

    const getEmptyText = () => {
      if (isError) return 'Không tải được danh sách nhóm.';
      return groups ? 'Chưa có nhóm nào.' : 'Đang tải nhóm…';
    };

    const selectColumn = withErrorTooltip(
      createSelectColumn<MemberRow>({
        searchPlaceholder: 'Tìm nhóm...',
        emptyText: getEmptyText(),
        getOptions: () => options,
        getValue: (row) => row.memberGroupUuid,
        setValue: (row, uuid) => ({ ...row, memberGroupUuid: uuid ?? '', unmatchedGroup: '' }),
      }),
      'memberGroupUuid',
    );
    const groupColumn: Partial<
      Column<MemberRow, SelectColumnOptions<MemberRow>, ReturnType<typeof matchGroup>>
    > = {
      ...selectColumn,
      prePasteValues: async (names: (string | undefined)[]) => {
        // An empty list on failure: the names then stay visible as unmatched groups.
        const loaded = await queryClient.ensureQueryData(memberGroupQueries.list()).catch(() => []);
        return fillMissingCells(names).map((name) => matchGroup(cleanCell(name), loaded));
      },
      pasteValue: ({ rowData, value }) => ({ ...rowData, ...value }),
      id: 'memberGroupUuid',
      title: 'Nhóm',
      basis: 240,
      minWidth: 110,
    };

    return [...nameColumns, groupColumn];
  }, [groups, isError, queryClient]);

  const rowErrors = new Map(
    rows.flatMap((row) => {
      const problem = getRowProblem(row);
      return problem ? [[row.id, { [problem.field]: problem.message }] as const] : [];
    }),
  );
  const stableRowErrors = useStableRowErrors(rowErrors);

  // Must not depend on `rows`: a new handler makes the grid re-render every cell.
  const handleChange = useCallback(
    (
      next: MemberRow[],
      operations: { type: string; fromRowIndex: number; toRowIndex: number }[],
    ) => {
      if (next.length === 0) return onChange([createEmptyMemberRow()]);

      const isEdited = (index: number) =>
        operations.some(
          ({ type, fromRowIndex, toRowIndex }) =>
            type === 'UPDATE' && index >= fromRowIndex && index < toRowIndex,
        );
      onChange(
        next.map((row, i) =>
          row.serverProblem && isEdited(i) ? { ...row, serverProblem: undefined } : row,
        ),
      );
    },
    [onChange],
  );
  const handleFocus = useCallback(() => {
    isEditingRef.current = true;
  }, []);
  const handleBlur = useCallback(() => {
    isEditingRef.current = false;
  }, []);

  return (
    <RowErrorsContext.Provider value={stableRowErrors}>
      <DynamicDataSheetGrid<MemberRow>
        ref={gridRef}
        className="data-grid border md:[&_.dsg-input]:text-sm!"
        value={rows}
        onChange={handleChange}
        columns={columns}
        gutterColumn={gutterColumn}
        rowKey="id"
        createRow={createEmptyMemberRow}
        duplicateRow={duplicateRow}
        autoAddRow
        addRowsComponent={false}
        disableContextMenu
        rowHeight={ROW_HEIGHT}
        height={MAX_HEIGHT}
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
    </RowErrorsContext.Provider>
  );
}
