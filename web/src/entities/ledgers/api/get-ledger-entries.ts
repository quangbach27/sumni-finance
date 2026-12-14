import type { paths } from '@/shared/api';
import { client, unwrap } from '@/shared/api';

import { mapLedgerEntry } from '../mapper/map-ledger-entry';
import type { LedgerEntryPage } from '../models/ledger-entry';

const PATH = '/api/v1/ledger-entries' as const;

export type GetLedgerEntriesQuery = paths[typeof PATH]['get']['parameters']['query'];

export async function getLedgerEntries(
  query?: GetLedgerEntriesQuery,
  signal?: AbortSignal,
): Promise<LedgerEntryPage> {
  const data = await unwrap(
    client.GET(PATH, {
      params: { query },
      signal,
    }),
  );

  return {
    items: data.items.map(mapLedgerEntry),
    pageInfo: {
      page: data.page_info.page,
      pageSize: data.page_info.page_size,
      totalCount: data.page_info.total_count,
    },
  };
}
