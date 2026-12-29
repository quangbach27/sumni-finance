import { useMutation, useQueryClient } from '@tanstack/react-query';

import { memberGroupQueries, memberQueries } from '@/entities/members';

import { client, unwrap } from '@/shared/api';

import type { MemberGroupSchema } from '../model/schema';

type UpdateMemberGroupInput = MemberGroupSchema & { memberGroupUuid: string };

export function useUpdateMemberGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ memberGroupUuid, displayName }: UpdateMemberGroupInput) =>
      unwrap(
        client.PATCH('/api/v1/member-groups/{member_group_uuid}', {
          params: { path: { member_group_uuid: memberGroupUuid } },
          body: { display_name: displayName },
        }),
      ),

    // Also after a failure: an unknown group means the cached list is stale.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: memberGroupQueries.all() }),
        // Members carry their group's name.
        queryClient.invalidateQueries({ queryKey: memberQueries.all() }),
      ]),
  });
}
