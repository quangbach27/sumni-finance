import { useMutation, useQueryClient } from '@tanstack/react-query';

import { categoryQueries } from '@/entities/ledgers';

import { client, type LedgersComponents, unwrap } from '@/shared/api';

export type UpsertCategoriesRequest = LedgersComponents['schemas']['UpsertCategoriesRequest'];

export function useUpsertCategories() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpsertCategoriesRequest) =>
      unwrap(client.PUT('/api/v1/categories', { body })),

    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryQueries.lists() }),
  });
}
