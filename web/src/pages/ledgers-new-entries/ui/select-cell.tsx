import { memo, useEffect, useRef } from 'react';

import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import type { CellProps } from 'react-datasheet-grid';

import { normalizeText } from '@/shared/lib/normalize-text';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/ui/shadcn/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/shadcn/popover';

export type SelectOption = { value: string; label: string };

export type SelectColumnOptions<T> = {
  getOptions: (rowData: T) => SelectOption[];
  getValue: (rowData: T) => string | null;
  setValue: (rowData: T, value: string | null) => T;
  searchPlaceholder: string;
};

type SelectCellProps<T> = CellProps<T, SelectColumnOptions<T>>;

function SelectCellComponent<T>({
  rowData,
  setRowData,
  focus,
  active,
  disabled,
  stopEditing,
  columnData: { getOptions, getValue, setValue, searchPlaceholder },
}: SelectCellProps<T>) {
  const options = getOptions(rowData);
  const value = getValue(rowData);
  const label = options.find((option) => option.value === value)?.label ?? '';

  // The grid has no API to move the active cell and ignores Tab while a `disableKeys`
  // cell is being edited, so after a pick we press Tab once editing has really ended.
  const advanceRef = useRef(false);
  useEffect(() => {
    if (focus || !advanceRef.current) return;
    advanceRef.current = false;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    // Child effects run before the grid's own, so its key listener still sees the old
    // `editing` state here; wait a frame for it to be refreshed.
    const frame = requestAnimationFrame(() =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })),
    );
    return () => cancelAnimationFrame(frame);
  }, [focus]);

  if (disabled) {
    return <span className="truncate px-2.5">{label}</span>;
  }

  const content = (
    <>
      <span className="truncate">{label}</span>
      {options.length > 0 && (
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
  if (!focus || options.length === 0) {
    return <div className={cellClassName}>{content}</div>;
  }

  const handleSelect = (next: string) => {
    setRowData(setValue(rowData, next));
    advanceRef.current = true;
    stopEditing({ nextRow: false });
  };

  return (
    <Popover
      open
      // The grid owns open/close: the click that follows the mousedown which started editing
      // would otherwise count as a trigger press and close the popover right after it opened.
      onOpenChange={(open, details) => {
        if (!open && details.reason !== 'trigger-press') stopEditing({ nextRow: false });
      }}
    >
      <PopoverTrigger render={<div />} nativeButton={false} tabIndex={-1} className={cellClassName}>
        {content}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--anchor-width) min-w-60 p-0"
        // The grid deselects its cell on clicks outside its DOM; keep picks inside the popover.
        onMouseDown={(event) => event.stopPropagation()}
        // Same for Enter: once a pick ends editing, the grid would see this very keydown
        // and start editing the cell again (reopening the popover).
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.stopPropagation();
        }}
      >
        <Command
          filter={(itemValue, search) =>
            normalizeText(itemValue).includes(normalizeText(search)) ? 1 : 0
          }
        >
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="mt-1">
            <CommandEmpty>Không tìm thấy.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  data-checked={option.value === value}
                  onSelect={() => handleSelect(option.value)}
                >
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export const SelectCell = memo(SelectCellComponent) as typeof SelectCellComponent;
