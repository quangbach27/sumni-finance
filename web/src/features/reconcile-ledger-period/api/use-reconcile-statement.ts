import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ledgerQueries } from '@/entities/ledgers';

import { client, unwrap } from '@/shared/api';

type ReconcileStatementInput = {
  periodUuid: string;
  statementUuid: string;
  actualBalance: number;
};

/** Only succeeds when the actual balance equals the system balance. */
export function useReconcileStatement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ periodUuid, statementUuid, actualBalance }: ReconcileStatementInput) =>
      unwrap(
        client.POST('/api/v1/ledger-periods/{ledger_period_uuid}/statements/reconcile', {
          params: { path: { ledger_period_uuid: periodUuid } },
          body: { statements: [{ statement_uuid: statementUuid, actual_balance: actualBalance }] },
        }),
      ),

    onSuccess: () => queryClient.invalidateQueries({ queryKey: ledgerQueries.all() }),
  });
}
