import { useMutation, useQueryClient } from '@tanstack/react-query';

import { fundSourceQueries } from '@/entities/fund-sources';

import { client, type LedgersComponents, unwrap } from '@/shared/api';

import type { CreateFundSourceSchema } from '../model/schema';

type CreateFundSourceRequest =
  LedgersComponents['schemas']['CreateFundSourceRequest'];

export function useCreateFundSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateFundSourceSchema) => {
      const fundSourceUuid = await unwrap(
        client.POST('/api/v1/fund-sources', {
          body: toCreateRequest(input),
        }),
      );

      return fundSourceUuid;
    },

    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: fundSourceQueries.lists() }),
  });
}

function toCreateRequest(
  input: CreateFundSourceSchema,
): CreateFundSourceRequest {
  const base = {
    name: input.name,
    start_balance: input.startBalance,
    currency: input.currency,
  };

  if (input.type === 'bank') {
    return {
      ...base,
      type: 'bank',
      details: {
        owner_name: input.ownerName,
        bank_code: input.bank.code,
        bank_bin: input.bank.bin,
        bank_short_name: input.bank.shortName,
        account_number: input.accountNumber,
      },
    };
  }

  return {
    ...base,
    type: 'cash',
    details: { owner_name: input.ownerName },
  };
}
