import type { paths } from '@/shared/api';
import { client, unwrap } from '@/shared/api';

import { mapLedgerPeriod } from '../mapper/map-ledger-period';
import type { LedgerPeriodPage } from '../models/ledger-period';

const PATH = '/api/v1/ledger-periods' as const;

export type GetPeriodsQuery = paths[typeof PATH]['get']['parameters']['query'];

export async function getPeriods(
  query?: GetPeriodsQuery,
  signal?: AbortSignal,
): Promise<LedgerPeriodPage> {
  const data = await unwrap(
    client.GET(PATH, {
      params: { query },
      signal,
    }),
  );

  return {
    items: data.items.map(mapLedgerPeriod),
    pageInfo: {
      page: data.page_info.page,
      pageSize: data.page_info.page_size,
      totalCount: data.page_info.total_count,
    },
  };
}
