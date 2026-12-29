import { useMutation, useQueryClient } from '@tanstack/react-query';

import { memberGroupQueries } from '@/entities/members';

import { client, unwrap } from '@/shared/api';

import type { MemberGroupSchema } from '../model/schema';

export function useCreateMemberGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ displayName }: MemberGroupSchema) =>
      unwrap(
        client.POST('/api/v1/member-groups', { body: { groups: [{ display_name: displayName }] } }),
      ),

    onSuccess: () => queryClient.invalidateQueries({ queryKey: memberGroupQueries.all() }),
  });
}
