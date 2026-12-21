import { useMutation, useQueryClient } from '@tanstack/react-query';

import { fundSourceQueries } from '@/entities/fund-sources';
import { ledgerEntryQueries, ledgerQueries } from '@/entities/ledgers';

import { client, unwrap } from '@/shared/api';

type VoidLedgerEntryInput = {
  entryUuid: string;
  periodUuid: string;
  reason: string;
};

export function useVoidLedgerEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ entryUuid, reason }: VoidLedgerEntryInput) =>
      unwrap(
        client.POST('/api/v1/ledger-entries/{ledger_entry_uuid}/void', {
          params: { path: { ledger_entry_uuid: entryUuid } },
          body: { reason },
        }),
      ),

    // The void adds a reversal entry and moves the fund source balance.
    onSuccess: (_data, { periodUuid }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerEntryQueries.all() }),
        queryClient.invalidateQueries({ queryKey: ledgerQueries.detail(periodUuid).queryKey }),
        queryClient.invalidateQueries({ queryKey: fundSourceQueries.all() }),
      ]),
  });
}
