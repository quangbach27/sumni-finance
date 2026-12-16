/** Whose entries the list shows: one period's (all its fund sources), or one fund source's (all periods). */
export type EntriesScope =
  { kind: 'period'; periodUuid: string } | { kind: 'fundSource'; fundSourceUuid: string };
