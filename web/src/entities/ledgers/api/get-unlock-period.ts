import { client, unwrap } from '@/shared/api';

import { mapLedgerPeriodDetail } from '../mapper/map-ledger-period';
import type { LedgerPeriodDetail } from '../models/ledger-period';

export async function getUnlockPeriod(
  signal?: AbortSignal,
): Promise<LedgerPeriodDetail> {
  const data = await unwrap(
    client.GET('/api/v1/ledger-periods/unlocked', { signal }),
  );

  return mapLedgerPeriodDetail(data.ledger_period);
}
