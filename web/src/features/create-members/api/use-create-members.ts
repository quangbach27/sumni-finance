import { useMutation, useQueryClient } from '@tanstack/react-query';

import { memberGroupQueries, memberQueries } from '@/entities/members';

import { client, type LedgersComponents, unwrap } from '@/shared/api';

export type CreateMembersRequest = LedgersComponents['schemas']['CreateMembersRequest'];

export function useCreateMembers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateMembersRequest) => unwrap(client.POST('/api/v1/members', { body })),

    // Also after a failure: an unknown group means the cached list is stale.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: memberGroupQueries.all() }),
        queryClient.invalidateQueries({ queryKey: memberQueries.lists() }),
      ]),
  });
}
