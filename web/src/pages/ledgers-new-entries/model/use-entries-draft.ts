import { useCallback, useEffect, useMemo, useReducer } from 'react';

import { BrowserStorage } from '@/shared/lib/browser-storage';

import { draftReducer } from './draft-reducer';
import { createEmptyRows, type DraftRow, isRowEmpty, ROWS_PER_BATCH } from './draft-row';

const loadRows = (storage: BrowserStorage<DraftRow[]>): DraftRow[] => {
  const stored = storage.getItem();
  if (!Array.isArray(stored) || stored.length === 0) return createEmptyRows();
  // Drafts stored before the member column existed have no `member`.
  return stored.map((row) => ({ ...row, member: row.member ?? null }));
};

/**
 * The grid rows of one period, kept in localStorage.
 * Remount (via `key`) when the period changes to load that period's draft.
 */
export function useEntriesDraft(periodUuid: string) {
  const storage = useMemo(
    () =>
      new BrowserStorage<DraftRow[]>(`ledger-entries-draft:${periodUuid}`, {
        persist: true,
      }),
    [periodUuid],
  );

  const [rows, dispatch] = useReducer(draftReducer, storage, loadRows);

  // The one place the draft is persisted; a draft with no content isn't kept.
  useEffect(() => {
    if (rows.every(isRowEmpty)) storage.removeItem();
    else storage.setItem(rows);
  }, [rows, storage]);

  const setRows = useCallback((next: DraftRow[]) => dispatch({ type: 'replaced', rows: next }), []);
  const addRows = useCallback(() => dispatch({ type: 'rowsAdded', count: ROWS_PER_BATCH }), []);
  const clear = useCallback(() => dispatch({ type: 'cleared' }), []);

  return { rows, setRows, addRows, clear };
}
