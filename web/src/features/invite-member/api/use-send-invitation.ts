import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invitationQueries } from '@/entities/identities';

import { client, unwrap } from '@/shared/api';

import type { InviteMemberSchema } from '../model/schema';

export function useSendInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: InviteMemberSchema) =>
      unwrap(client.POST('/api/v1/invitations', { body: input })),

    onSuccess: () => queryClient.invalidateQueries({ queryKey: invitationQueries.lists() }),
  });
}
