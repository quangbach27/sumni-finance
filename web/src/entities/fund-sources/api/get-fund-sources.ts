import type { paths } from '@/shared/api';
import { client, unwrap } from '@/shared/api';

import { mapFundSource } from '../mapper/map-fund-source';
import type { FundSource } from '../models/fund-source';

const PATH = '/api/v1/fund-sources' as const;

export type GetFundSourceQuery = paths[typeof PATH]['get']['parameters']['query'];

export async function getFundSources(
  query?: GetFundSourceQuery,
  signal?: AbortSignal,
): Promise<FundSource[]> {
  const data = await unwrap(
    client.GET(PATH, {
      params: { query },
      signal,
    }),
  );

  return data.fund_sources.map((dto) => mapFundSource({ dto }));
}
