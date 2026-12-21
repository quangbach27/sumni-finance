import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invitationQueries } from '@/entities/identities';

import { client, unwrap } from '@/shared/api';

export function useRevokeInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      unwrap(
        client.POST('/api/v1/invitations/{invitation_id}/revoke', {
          params: { path: { invitation_id: invitationId } },
        }),
      ),

    onSettled: () => queryClient.invalidateQueries({ queryKey: invitationQueries.lists() }),
  });
}
