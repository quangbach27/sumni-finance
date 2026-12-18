import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ledgerEntryQueries, ledgerQueries } from '@/entities/ledgers';

import { client, unwrap } from '@/shared/api';

/** Locks a closed period for good. Every fund source must be reconciled first. */
export function useReconcileLedgerPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ periodUuid }: { periodUuid: string }) =>
      unwrap(
        client.POST('/api/v1/ledger-periods/{ledger_period_uuid}/reconcile', {
          params: { path: { ledger_period_uuid: periodUuid } },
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
