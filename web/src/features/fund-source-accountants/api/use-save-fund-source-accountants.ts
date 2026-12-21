import { useMutation, useQueryClient } from '@tanstack/react-query';

import { accessGrantQueries, fundSourceScope } from '@/entities/access-grants';

import { client, unwrap } from '@/shared/api';

import { ACCOUNTANT_ENTRY_ACTIONS } from '../model/accountant-grant';

export type SaveFundSourceAccountantsInput = {
  fundSourceUuid: string;
  /** User ids to give access to. */
  toGrant: string[];
  /** Access grant uuids to revoke. */
  toRevoke: string[];
};

export type SaveFundSourceAccountantsResult = {
  failed: number;
  /** The first error, to explain why something failed. */
  error?: unknown;
};

/**
 * Applies every staged change at once. Each change is its own request, so some can
 * fail while others succeed: the result counts the failures, and the grant list is
 * refetched either way.
 */
export function useSaveFundSourceAccountants() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fundSourceUuid,
      toGrant,
      toRevoke,
    }: SaveFundSourceAccountantsInput): Promise<SaveFundSourceAccountantsResult> => {
      const scope = fundSourceScope(fundSourceUuid);

      const results = await Promise.allSettled([
        ...toGrant.map((userId) =>
          unwrap(
            client.POST('/api/v1/access-grants', {
              body: {
                user_id: userId,
                resource: 'ledger_entry',
                actions: ACCOUNTANT_ENTRY_ACTIONS,
                scope,
              },
            }),
          ),
        ),
        ...toRevoke.map((grantUuid) =>
          unwrap(
            client.DELETE('/api/v1/access-grants/{access_grant_uuid}', {
              params: { path: { access_grant_uuid: grantUuid } },
            }),
          ),
        ),
      ]);

      const rejected = results.filter((r) => r.status === 'rejected');

      return { failed: rejected.length, error: rejected[0]?.reason };
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: accessGrantQueries.lists() }),
  });
}
