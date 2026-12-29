import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ledgerEntryQueries } from '@/entities/ledgers';

import { client, unwrap } from '@/shared/api';

type UpdateLedgerEntryInput = {
  entryUuid: string;
  description: string;
  /** The most specific category: the tag when one is chosen. */
  categoryUuid: string;
  /** `null` removes the member. */
  memberUuid: string | null;
};

export function useUpdateLedgerEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ entryUuid, description, categoryUuid, memberUuid }: UpdateLedgerEntryInput) =>
      unwrap(
        client.PATCH('/api/v1/ledger-entries/{ledger_entry_uuid}', {
          params: { path: { ledger_entry_uuid: entryUuid } },
          body: {
            description,
            category_uuid: categoryUuid,
            member_uuid: memberUuid ?? undefined,
          },
        }),
      ),

    // Only the text, category and member change; balances, periods and fund sources stay the same.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ledgerEntryQueries.all() }),
  });
}
