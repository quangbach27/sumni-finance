import { queryOptions } from '@tanstack/react-query';

import { getLedgerEntries, type GetLedgerEntriesQuery } from './get-ledger-entries';
import { getLedgerEntry } from './get-ledger-entry';

const PATH_PREFIX = '/api/v1/ledger-entries' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: (query?: GetLedgerEntriesQuery) =>
    queryOptions({
      queryKey: [...queries.lists(), query] as const,
      queryFn: ({ signal }) => getLedgerEntries(query, signal),
    }),

  details: () => [...queries.all(), 'detail'] as const,
  detail: (uuid: string) =>
    queryOptions({
      queryKey: [...queries.details(), uuid] as const,
      queryFn: ({ signal }) => getLedgerEntry(uuid, signal),
    }),
};
