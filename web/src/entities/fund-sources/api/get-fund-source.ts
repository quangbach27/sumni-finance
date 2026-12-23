import { client, unwrap } from '@/shared/api';

import { mapFundSource } from '../mapper/map-fund-source';
import type { FundSource } from '../models/fund-source';

export async function getFundSource(
  fundSourceUuid: string,
  signal?: AbortSignal,
): Promise<FundSource> {
  const data = await unwrap(
    client.GET('/api/v1/fund-sources/{fund_source_uuid}', {
      params: { path: { fund_source_uuid: fundSourceUuid } },
      signal,
    }),
  );

  return mapFundSource({ dto: data?.fund_source, latestEntryAt: data?.latest_entry_at });
}
