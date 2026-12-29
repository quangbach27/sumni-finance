import { useContext } from 'react';

import { TriangleAlertIcon } from 'lucide-react';

import { RowErrorsContext } from './cell-error';

/** Row number for the gutter, with a warning icon when the row has errors. */
export function RowNumber({ rowId, rowNumber }: { rowId: string; rowNumber: number }) {
  const hasErrors = useContext(RowErrorsContext).has(rowId);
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
}
