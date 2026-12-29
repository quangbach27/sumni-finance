import { memo } from 'react';

import { cn } from 'cn';
import type { CellProps } from 'react-datasheet-grid';

import { MemberCombobox, MemberLabel, type MemberRef } from '@/entities/members';

import { areCellPropsEqual } from '@/shared/ui/data-grid/cell-props-equal';
import { useFinishPick } from '@/shared/ui/data-grid/use-finish-pick';
import { ComboboxTrigger } from '@/shared/ui/shadcn/combobox';

import type { DraftRow } from '../model/draft-row';

const CELL_CLASS =
  'flex size-full min-w-0 cursor-default items-center px-2.5 text-left outline-none';

/** The row's member, picked from a popover like `SelectCell`, but loaded from the API. */
function MemberCellComponent<T extends DraftRow>({
  rowData,
  setRowData,
  focus,
  disabled,
  stopEditing,
}: CellProps<T, unknown>) {
  const { member } = rowData;
  const finishPick = useFinishPick(focus, stopEditing);

  if (disabled) {
    return <div className={CELL_CLASS}>{member && <MemberLabel member={member} />}</div>;
  }

  const content = member ? (
    <MemberLabel member={member} />
  ) : (
    <span className="text-muted-foreground">+ Gán</span>
  );

  // `focus` means the grid is editing this cell; other cells skip the popover entirely.
  if (!focus) return <div className={CELL_CLASS}>{content}</div>;

  const handleChange = (next: MemberRef | null) => {
    setRowData({ ...rowData, member: next && { uuid: next.uuid, fullName: next.fullName } });
    finishPick();
  };

  // The grid owns open/close and tracks its own active cell and keys; see `SelectCell` for
  // why each of these events is kept from it.
  return (
    <MemberCombobox
      open
      value={member}
      onChange={handleChange}
      clearLabel="Bỏ gán"
      onOpenChange={(open, details) => {
        if (open || details.reason === 'trigger-press' || details.reason === 'item-press') return;
        stopEditing({ nextRow: false });
      }}
      contentProps={{
        finalFocus: false,
        onMouseDown: (event) => event.stopPropagation(),
        onKeyDown: (event) => {
          if (event.key === 'Enter') event.stopPropagation();
        },
      }}
    >
      <ComboboxTrigger
        render={<div />}
        nativeButton={false}
        tabIndex={-1}
        className={cn(CELL_CLASS, '[&>svg:last-child]:hidden')}
      >
        {content}
      </ComboboxTrigger>
    </MemberCombobox>
  );
}

export const MemberCell = memo(
  MemberCellComponent,
  areCellPropsEqual,
) as typeof MemberCellComponent;
