import { useMutation, useQueryClient } from '@tanstack/react-query';

import { accessGrantQueries } from '@/entities/access-grants';
import { type MemberRole, organizationQueries } from '@/entities/identities';

import { client, unwrap } from '@/shared/api';

type ChangeMemberRoleInput = {
  userId: string;
  role: MemberRole;
};

export function useChangeMemberRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }: ChangeMemberRoleInput) =>
      unwrap(
        client.PUT('/api/v1/organization-members/{user_id}/role', {
          params: { path: { user_id: userId } },
          body: { role },
        }),
      ),

    // Demoting to viewer revokes the member's grants on the server.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationQueries.members() }),
        queryClient.invalidateQueries({ queryKey: accessGrantQueries.lists() }),
      ]),
  });
}
