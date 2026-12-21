import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ledgerEntryQueries, ledgerQueries } from '@/entities/ledgers';

import { client, unwrap } from '@/shared/api';

type ReopenLedgerPeriodInput = {
  periodUuid: string;
  reason: string;
};

export function useReopenLedgerPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ periodUuid, reason }: ReopenLedgerPeriodInput) =>
      unwrap(
        client.POST('/api/v1/ledger-periods/{ledger_period_uuid}/reopen', {
          params: { path: { ledger_period_uuid: periodUuid } },
          body: { reason },
        }),
      ),

    // Entries carry the status of their period.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerQueries.all() }),
        queryClient.invalidateQueries({ queryKey: ledgerEntryQueries.all() }),
      ]),
  });
}
