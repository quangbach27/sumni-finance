import {
  type EntriesScope,
  LedgerEntriesList,
  LedgersEntriesTable,
} from '@/features/ledger-entries-list';

import { EntriesEmptyState } from './entries-empty-state';

type PeriodEntriesProps = {
  periodUuid: string;
};

/** The period's entries list. The page loads it lazily, so the list feature stays out of its chunk. */
export function PeriodEntries({ periodUuid }: PeriodEntriesProps) {
  const scope: EntriesScope = { kind: 'period', periodUuid };

  return (
    <LedgerEntriesList scope={scope} emptyState={<EntriesEmptyState periodUuid={periodUuid} />}>
      <LedgersEntriesTable scope={scope} />
    </LedgerEntriesList>
  );
}
