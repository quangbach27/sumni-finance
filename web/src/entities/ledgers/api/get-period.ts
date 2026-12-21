import { client, unwrap } from '@/shared/api';

import { mapLedgerPeriodDetail } from '../mapper/map-ledger-period';
import type { LedgerPeriodDetail } from '../models/ledger-period';

export async function getPeriod(
  ledgerPeriodUuid: string,
  signal?: AbortSignal,
): Promise<LedgerPeriodDetail> {
  const data = await unwrap(
    client.GET('/api/v1/ledger-periods/{ledger_period_uuid}', {
      params: { path: { ledger_period_uuid: ledgerPeriodUuid } },
      signal,
    }),
  );

  return mapLedgerPeriodDetail(data.ledger_period);
}
