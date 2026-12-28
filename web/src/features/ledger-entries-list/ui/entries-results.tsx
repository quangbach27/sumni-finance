import type { ReactNode } from 'react';

import type { LedgerEntryPage } from '@/entities/ledgers';

import { TableResults } from '@/shared/ui/table-results';

import type { EntriesScope } from '../model/entries-scope';
import { useLedgerEntriesQuery } from '../model/use-ledger-entries-query';

const selectTotalCount = (page: LedgerEntryPage) => page.pageInfo.totalCount;

type EntriesResultsProps = {
  scope: EntriesScope;
  /** The rows. */
  children: ReactNode;
};

/** The card around the rows: loading state, no-results, and the pagination footer. */
export function EntriesResults({ scope, children }: EntriesResultsProps) {
  const { data: totalCount, isPlaceholderData } = useLedgerEntriesQuery(scope, selectTotalCount);

  return (
    <TableResults
      totalCount={totalCount}
      isStale={isPlaceholderData}
      itemLabel="bút toán"
      emptyTitle="Không có bút toán phù hợp"
    >
      {children}
    </TableResults>
  );
}
