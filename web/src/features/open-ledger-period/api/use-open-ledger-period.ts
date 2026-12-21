import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ledgerQueries } from '@/entities/ledgers';

import { client, type LedgersComponents, unwrap } from '@/shared/api';

import type { OpenLedgerPeriodSchema } from '../model/schema';

type OpenLedgerPeriodRequest = LedgersComponents['schemas']['OpenLedgerPeriodRequest'];

export function useOpenLedgerPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: OpenLedgerPeriodSchema) =>
      unwrap(
        client.POST('/api/v1/ledger-periods', {
          body: toOpenRequest(input),
        }),
      ),

    onSuccess: () => queryClient.invalidateQueries({ queryKey: ledgerQueries.unlocks() }),
  });
}

function toOpenRequest(input: OpenLedgerPeriodSchema): OpenLedgerPeriodRequest {
  return {
    name: input.name,
    open_date: input.openDate.toISOString(),
    close_date: input.closeDate.toISOString(),
    fund_source_uuids: input.fundSourceUuids,
  };
}
