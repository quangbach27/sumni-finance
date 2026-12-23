import { useMutation, useQueryClient } from '@tanstack/react-query';

import { accessGrantQueries } from '@/entities/access-grants';

import { client, unwrap } from '@/shared/api';

export function useRevokeAccessGrant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (grantUuid: string) =>
      unwrap(
        client.DELETE('/api/v1/access-grants/{access_grant_uuid}', {
          params: { path: { access_grant_uuid: grantUuid } },
        }),
      ),

    onSettled: () => queryClient.invalidateQueries({ queryKey: accessGrantQueries.lists() }),
  });
}
