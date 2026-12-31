import {
  type EntriesScope,
  LedgerEntriesList,
  LedgersEntriesTable,
} from '@/features/ledger-entries-list';

import { FundSourceEntriesEmptyState } from './fund-source-entries-empty-state';

type FundSourceEntriesProps = {
  fundSourceUuid: string;
};

/** The fund source's entries list. The page loads it lazily, so the list feature stays out of its chunk. */
export function FundSourceEntries({ fundSourceUuid }: FundSourceEntriesProps) {
  const scope: EntriesScope = { kind: 'fundSource', fundSourceUuid };

  return (
    <LedgerEntriesList scope={scope} emptyState={<FundSourceEntriesEmptyState />}>
      <LedgersEntriesTable scope={scope} />
    </LedgerEntriesList>
  );
}
