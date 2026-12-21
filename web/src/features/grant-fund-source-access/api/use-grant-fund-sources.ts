import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  accessGrantQueries,
  fundSourceScope,
  LEDGER_ENTRY_WRITE_ACTIONS,
} from '@/entities/access-grants';

import { client, unwrap } from '@/shared/api';

export type GrantFundSourcesInput = {
  userId: string;
  fundSourceUuids: string[];
};

export type GrantFundSourcesResult = {
  /** Fund sources whose grant failed, to keep them selected for a retry. */
  failedUuids: string[];
  /** The first error, to explain why something failed. */
  error?: unknown;
};

/**
 * Lets one user post, edit and void the entries of several fund sources. Each fund source
 * is its own request, so some can fail while others succeed; the grant list is refetched
 * either way.
 */
export function useGrantFundSources() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      fundSourceUuids,
    }: GrantFundSourcesInput): Promise<GrantFundSourcesResult> => {
      const results = await Promise.allSettled(
        fundSourceUuids.map((fundSourceUuid) =>
          unwrap(
            client.POST('/api/v1/access-grants', {
              body: {
                user_id: userId,
                resource: 'ledger_entry',
                actions: LEDGER_ENTRY_WRITE_ACTIONS,
                scope: fundSourceScope(fundSourceUuid),
              },
            }),
          ),
        ),
      );

      const failedUuids = fundSourceUuids.filter((_, i) => results[i].status === 'rejected');
      const firstRejected = results.find((r) => r.status === 'rejected');

      return { failedUuids, error: firstRejected?.reason };
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: accessGrantQueries.lists() }),
  });
}
