import { useMutation, useQueryClient } from '@tanstack/react-query';

import { memberGroupQueries, memberQueries } from '@/entities/members';

import { client, unwrap } from '@/shared/api';

type SetMemberActiveInput = { memberUuid: string; active: boolean };

export function useSetMemberActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ memberUuid, active }: SetMemberActiveInput) => {
      const options = { params: { path: { member_uuid: memberUuid } } };

      return active
        ? unwrap(client.POST('/api/v1/members/{member_uuid}/activate', options))
        : unwrap(client.POST('/api/v1/members/{member_uuid}/deactivate', options));
    },

    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: memberQueries.lists() }),
        // The groups carry their number of active members.
        queryClient.invalidateQueries({ queryKey: memberGroupQueries.all() }),
      ]),
  });
}
