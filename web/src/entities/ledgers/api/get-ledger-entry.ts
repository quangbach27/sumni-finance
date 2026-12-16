import { client, unwrap } from '@/shared/api';

import { mapLedgerEntry } from '../mapper/map-ledger-entry';
import type { LedgerEntry } from '../models/ledger-entry';

const PATH = '/api/v1/ledger-entries/{ledger_entry_uuid}' as const;

export async function getLedgerEntry(uuid: string, signal?: AbortSignal): Promise<LedgerEntry> {
  const data = await unwrap(
    client.GET(PATH, {
      params: { path: { ledger_entry_uuid: uuid } },
      signal,
    }),
  );

  return mapLedgerEntry(data.entry);
}
