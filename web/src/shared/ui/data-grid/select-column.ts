import type { Column } from 'react-datasheet-grid';

import { SelectCell, type SelectColumnOptions, type SelectOption } from './select-cell';

export type { SelectOption };

const findByLabel = (options: SelectOption[], label: string) => {
  const needle = label.trim().toLowerCase();
  return options.find((option) => option.label.toLowerCase() === needle)?.value ?? null;
};

/** A grid column that picks from a searchable popover; copy/paste goes by label. */
export function createSelectColumn<T>(
  options: SelectColumnOptions<T>,
): Column<T, SelectColumnOptions<T>> {
  const { getOptions, getValue, setValue } = options;

  return {
    component: SelectCell,
    columnData: options,
    disableKeys: true,
    keepFocus: true,
    deleteValue: ({ rowData }) => setValue(rowData, null),
    copyValue: ({ rowData }) =>
      getOptions(rowData).find((option) => option.value === getValue(rowData))?.label ?? null,
    pasteValue: ({ rowData, value }) => setValue(rowData, findByLabel(getOptions(rowData), value)),
    isCellEmpty: ({ rowData }) => !getValue(rowData),
  };
}
