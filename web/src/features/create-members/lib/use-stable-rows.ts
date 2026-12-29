import { useState } from 'react';

import type { MemberRow } from '../model/schema';

const isSameRow = (a: MemberRow, b: MemberRow) =>
  a.fullName === b.fullName &&
  a.nickname === b.nickname &&
  a.memberGroupUuid === b.memberGroupUuid &&
  a.unmatchedGroup === b.unmatchedGroup &&
  a.serverProblem?.field === b.serverProblem?.field &&
  a.serverProblem?.message === b.serverProblem?.message;

function reuseRows(previous: MemberRow[], next: MemberRow[]) {
  const previousById = new Map(previous.map((row) => [row.id, row]));
  return next.map((row) => {
    const previousRow = previousById.get(row.id);
    return previousRow && isSameRow(previousRow, row) ? previousRow : row;
  });
}

/**
 * Gives unchanged rows back their previous identity. react-hook-form deep-copies the list on
 * every change, which would re-render every memoized grid cell on each key press.
 */
export function useStableRows(rows: MemberRow[]) {
  const [stable, setStable] = useState({ source: rows, rows });
  if (stable.source === rows) return stable.rows;

  const next = { source: rows, rows: reuseRows(stable.rows, rows) };
  setStable(next);
  return next.rows;
}
