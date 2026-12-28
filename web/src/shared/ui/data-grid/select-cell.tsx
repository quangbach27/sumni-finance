import { memo } from 'react';

import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import type { CellProps } from 'react-datasheet-grid';

import { normalizeText } from '@/shared/lib/normalize-text';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/shared/ui/shadcn/combobox';

import { areCellPropsEqual } from './cell-props-equal';
import { useFinishPick } from './use-finish-pick';

export type SelectOption = {
  value: string;
  label: string;
  /** Second line under the label in the popover. */
  description?: string;
};

export type SelectColumnOptions<T> = {
  getOptions: (rowData: T) => SelectOption[];
  getValue: (rowData: T) => string | null;
  setValue: (rowData: T, value: string | null) => T;
  searchPlaceholder: string;
  /** Shown in the popover when there are no options; without it, an empty cell does not open. */
  emptyText?: string;
};

type SelectCellProps<T> = CellProps<T, SelectColumnOptions<T>>;

function SelectCellComponent<T>({
  rowData,
  setRowData,
  focus,
  active,
  disabled,
  stopEditing,
  columnData: { getOptions, getValue, setValue, searchPlaceholder, emptyText },
}: SelectCellProps<T>) {
  const options = getOptions(rowData);
  const value = getValue(rowData);
  const selected = options.find((option) => option.value === value) ?? null;
  const label = selected?.label ?? '';
  const canOpen = options.length > 0 || Boolean(emptyText);

  const finishPick = useFinishPick(focus, stopEditing);

  if (disabled) {
    return <span className="truncate px-2.5">{label}</span>;
  }

  const content = (
    <>
      <span className="truncate">{label}</span>
      {canOpen && (
        <ChevronDownIcon
          aria-hidden
          className={cn(
            'text-muted-foreground pointer-events-none absolute right-2 size-4',
            active && 'text-foreground',
          )}
        />
      )}
    </>
  );
  const cellClassName =
    'relative flex size-full min-w-0 cursor-default items-center pr-7 pl-2.5 outline-none';

  // `focus` means the grid is editing this cell (Enter / double click). Other cells skip the
  // popover entirely, which keeps scrolling cheap.
  if (!focus || !canOpen) {
    return <div className={cellClassName}>{content}</div>;
  }

  const handleSelect = (next: string) => {
    setRowData(setValue(rowData, next));
    finishPick();
  };

  return (
    <Combobox
      open
      items={options}
      value={selected}
      onValueChange={(option) => option && handleSelect(option.value)}
      itemToStringLabel={(option) => option.label}
      isItemEqualToValue={(a, b) => a.value === b.value}
      filter={(option, query) => normalizeText(option.label).includes(normalizeText(query))}
      autoHighlight
      // The grid owns open/close: the click that follows the mousedown which started editing
      // would otherwise count as a trigger press and close the popup right after it opened.
      // A pick ends editing itself in `handleSelect`.
      onOpenChange={(open, details) => {
        if (open || details.reason === 'trigger-press' || details.reason === 'item-press') return;
        stopEditing({ nextRow: false });
      }}
    >
      <ComboboxTrigger
        render={<div />}
        nativeButton={false}
        tabIndex={-1}
        // `content` already draws the chevron; hide the one the trigger appends.
        className={cn(cellClassName, '[&>svg:last-child]:hidden')}
      >
        {content}
      </ComboboxTrigger>
      <ComboboxContent
        className="min-w-60"
        // The grid tracks its own active cell. Inside a dialog, returning the focus would land on
        // the grid's first tab stop and select the first row.
        finalFocus={false}
        // The grid deselects its cell on clicks outside its DOM; keep picks inside the popup.
        onMouseDown={(event) => event.stopPropagation()}
        // Same for Enter: once a pick ends editing, the grid would see this very keydown
        // and start editing the cell again (reopening the popup).
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.stopPropagation();
        }}
      >
        <ComboboxInput showTrigger={false} placeholder={searchPlaceholder} />
        <ComboboxEmpty>{(options.length === 0 && emptyText) || 'Không tìm thấy.'}</ComboboxEmpty>
        <ComboboxList className="mt-1">
          {(option: SelectOption) => (
            <ComboboxItem key={option.value} value={option}>
              {option.description ? (
                <div className="min-w-0">
                  <div className="truncate font-semibold">{option.label}</div>
                  <div className="text-muted-foreground text-xs">{option.description}</div>
                </div>
              ) : (
                option.label
              )}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

export const SelectCell = memo(
  SelectCellComponent,
  areCellPropsEqual,
) as typeof SelectCellComponent;
