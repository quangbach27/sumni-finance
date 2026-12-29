import { createContext, memo, useContext, useState } from 'react';

import { cn } from 'cn';
import type { CellComponent, CellProps, Column } from 'react-datasheet-grid';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/shadcn/tooltip';

import { areCellPropsEqual } from './cell-props-equal';

type RowWithId = { id: string };

/** Message of each invalid field (the grid column) of a row. */
type RowErrors = Partial<Record<string, string>>;

export const RowErrorsContext = createContext<ReadonlyMap<string, RowErrors>>(new Map());

/** Whether both maps hold the same message for every row and field. */
function areRowErrorsEqual(a: ReadonlyMap<string, RowErrors>, b: ReadonlyMap<string, RowErrors>) {
  if (a.size !== b.size) return false;
  for (const [id, errorsA] of a) {
    const errorsB = b.get(id);
    if (!errorsB) return false;
    const fields = Object.keys(errorsA);
    if (fields.length !== Object.keys(errorsB).length) return false;
    if (fields.some((field) => errorsA[field] !== errorsB[field])) return false;
  }
  return true;
}

/**
 * Keeps the previous map while the errors are the same. Every edit builds a new map, which
 * would re-render every cell reading `RowErrorsContext` on each keystroke.
 */
export function useStableRowErrors<T extends ReadonlyMap<string, RowErrors>>(rowErrors: T): T {
  const [stable, setStable] = useState(rowErrors);
  if (stable === rowErrors || areRowErrorsEqual(stable, rowErrors)) return stable;

  setStable(rowErrors);
  return rowErrors;
}

// Wrapped components must keep a stable identity, or the grid would remount
// (and unfocus) cells whenever the errors change.
const cache = new WeakMap<object, Map<string, CellComponent>>();

function createCellWithError<T extends RowWithId, C>(Cell: CellComponent<T, C>, field: string) {
  function CellWithError(props: CellProps<T, C>) {
    const message = useContext(RowErrorsContext).get(props.rowData.id)?.[field];
    const [hovered, setHovered] = useState(false);

    // `Cell` stays the first child so it is not remounted when an error appears, and the
    // tooltip is only mounted for invalid cells (keeps scrolling cheap).
    return (
      <div
        className={cn(
          'relative flex size-full min-w-0 items-center',
          message && 'bg-destructive/10',
        )}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <Cell {...props} />
        {message && (
          // Not hoverable: it covers the cell above, which must stay clickable.
          <Tooltip open={hovered || props.active} disableHoverablePopup>
            <TooltipTrigger render={<span className="pointer-events-none absolute inset-0" />} />
            <TooltipContent side="top" className="bg-destructive text-muted">
              {message}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    );
  }
  return memo(CellWithError, areCellPropsEqual);
}

function withCellError<T extends RowWithId, C>(
  Cell: CellComponent<T, C>,
  field: string,
): CellComponent<T, C> {
  let byField = cache.get(Cell);
  if (!byField) {
    byField = new Map();
    cache.set(Cell, byField);
  }
  let wrapped = byField.get(field);
  if (!wrapped) {
    wrapped = createCellWithError(Cell, field) as CellComponent;
    byField.set(field, wrapped);
  }
  return wrapped as CellComponent<T, C>;
}

/** Shows the cell's validation message in a tooltip while it is hovered or selected. */
export function withErrorTooltip<T extends RowWithId, C>(
  column: Partial<Column<T, C>>,
  field: string,
): Partial<Column<T, C>> {
  return column.component
    ? { ...column, component: withCellError(column.component, field) }
    : column;
}
