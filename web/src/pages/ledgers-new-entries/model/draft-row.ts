import type { MemberRef } from '@/entities/members';

/** One editable row of the entries grid, as cached in localStorage. */
export type DraftRow = {
  id: string;
  /** `yyyy-MM-dd`, inside the period. */
  occurredAt: string | null;
  categoryUuid: string | null;
  /** A sub-category of `categoryUuid`. */
  tagUuid: string | null;
  description: string | null;
  /** With the name, so a stored draft shows it without a request. */
  member: MemberRef | null;
  inflow: number | null;
  outflow: number | null;
};

export const ROWS_PER_BATCH = 10;

export const createEmptyRow = (): DraftRow => ({
  id: crypto.randomUUID(),
  occurredAt: null,
  categoryUuid: null,
  tagUuid: null,
  description: null,
  member: null,
  inflow: null,
  outflow: null,
});

export const createEmptyRows = (count = ROWS_PER_BATCH) =>
  Array.from({ length: count }, createEmptyRow);

export const isRowEmpty = (row: DraftRow) =>
  !row.occurredAt &&
  !row.categoryUuid &&
  !row.tagUuid &&
  !row.description?.trim() &&
  !row.member &&
  !row.inflow &&
  !row.outflow;
