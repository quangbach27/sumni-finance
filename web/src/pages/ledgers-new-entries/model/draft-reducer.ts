import { createEmptyRows, type DraftRow } from './draft-row';

export type DraftAction =
  /** The grid's rows after an edit or paste. */
  | { type: 'replaced'; rows: DraftRow[] }
  | { type: 'rowsAdded'; count: number }
  | { type: 'cleared' };

/** Typing an amount on one side clears the other, so a row has one direction. */
function clearOppositeAmount(next: DraftRow, prev?: DraftRow): DraftRow {
  if (!prev) return next;
  if (next.inflow !== prev.inflow && next.inflow !== null && next.outflow !== null) {
    return { ...next, outflow: null };
  }
  if (next.outflow !== prev.outflow && next.outflow !== null && next.inflow !== null) {
    return { ...next, inflow: null };
  }
  return next;
}

export function draftReducer(state: DraftRow[], action: DraftAction): DraftRow[] {
  switch (action.type) {
    case 'replaced': {
      const prevById = new Map(state.map((row) => [row.id, row]));
      return action.rows.map((row) => clearOppositeAmount(row, prevById.get(row.id)));
    }
    case 'rowsAdded':
      return [...state, ...createEmptyRows(action.count)];
    case 'cleared':
      return createEmptyRows();
  }
}
