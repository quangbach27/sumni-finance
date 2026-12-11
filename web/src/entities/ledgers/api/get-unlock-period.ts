import { client, unwrap } from '@/shared/api';
import { ApiError } from '@/shared/model/api-error';

import { mapLedgerPeriodDetail } from '../mapper/map-ledger-period';
import type { LedgerPeriodDetail } from '../models/ledger-period';

/** Resolves to `null` when every period is reconciled, or none exists yet. */
export async function getUnlockPeriod(signal?: AbortSignal): Promise<LedgerPeriodDetail | null> {
  try {
    const data = await unwrap(client.GET('/api/v1/ledger-periods/unlocked', { signal }));

    return mapLedgerPeriodDetail(data.ledger_period);
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) return null;
    throw error;
  }
}
