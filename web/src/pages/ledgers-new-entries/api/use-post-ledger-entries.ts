import { useMutation, useQueryClient } from '@tanstack/react-query';

import { fundSourceQueries } from '@/entities/fund-sources';
import { ledgerEntryQueries, ledgerQueries } from '@/entities/ledgers';

import { client, unwrap } from '@/shared/api';

import { type EntryRowSchema, toLedgerEntryInput } from '../model/schema';

type PostLedgerEntriesInput = {
  fundSourceUuid: string;
  rows: EntryRowSchema[];
};

export function usePostLedgerEntries(periodUuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fundSourceUuid, rows }: PostLedgerEntriesInput) =>
      unwrap(
        client.POST('/api/v1/ledger-periods/{ledger_period_uuid}/entries', {
          params: { path: { ledger_period_uuid: periodUuid } },
          body: {
            fund_source_uuid: fundSourceUuid,
            entries: rows.map(toLedgerEntryInput),
          },
        }),
      ),

    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerQueries.all() }),
        queryClient.invalidateQueries({ queryKey: ledgerEntryQueries.all() }),
        queryClient.invalidateQueries({ queryKey: fundSourceQueries.all() }),
      ]),
  });
}
