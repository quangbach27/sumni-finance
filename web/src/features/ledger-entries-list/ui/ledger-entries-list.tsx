import type { ReactNode } from 'react';

import type { LedgerEntryPage } from '@/entities/ledgers';

import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import {
  FilterBar,
  type FilterConfig,
  TableParamsProvider,
  useTableParamsState,
} from '@/shared/ui/table-filters';

import { useFundSourceFilterConfig, usePeriodFilterConfig } from '../model/entries-filter-config';
import type { EntriesScope } from '../model/entries-scope';
import { useLedgerEntriesQuery } from '../model/use-ledger-entries-query';

import { EntriesResults } from './entries-results';

const DEFAULT_PAGE_SIZE = 20;

const selectTotalCount = (page: LedgerEntryPage) => page.pageInfo.totalCount;

type LedgerEntriesListProps = {
  scope: EntriesScope;
  /** Shown instead of the list when the scope has no entries and no filter is applied. */
  emptyState: ReactNode;
  /** The rows, e.g. `<LedgersEntriesTable />`. Rendered inside the table params provider. */
  children: ReactNode;
};

/** The entries of a period or a fund source: filter bar, the rows passed as children, and pagination. */
export function LedgerEntriesList(props: LedgerEntriesListProps) {
  const { scope } = props;
  // One component per scope, so each calls only its own config hook.
  return scope.kind === 'period' ? (
    <PeriodEntriesList periodUuid={scope.periodUuid} {...props} />
  ) : (
    <FundSourceEntriesList {...props} />
  );
}

function PeriodEntriesList({
  periodUuid,
  ...props
}: LedgerEntriesListProps & { periodUuid: string }) {
  return <EntriesListProvider config={usePeriodFilterConfig(periodUuid)} {...props} />;
}

function FundSourceEntriesList(props: LedgerEntriesListProps) {
  return <EntriesListProvider config={useFundSourceFilterConfig()} {...props} />;
}

function EntriesListProvider({
  config,
  ...props
}: LedgerEntriesListProps & { config: FilterConfig[] }) {
  return (
    <TableParamsProvider config={config} defaultPageSize={DEFAULT_PAGE_SIZE}>
      <EntriesListBody {...props} />
    </TableParamsProvider>
  );
}

function EntriesListBody({ scope, emptyState, children }: LedgerEntriesListProps) {
  const { hasActiveFilters } = useTableParamsState();
  // Only the count: new rows don't re-render the bar.
  const {
    data: totalCount = 0,
    isPending,
    isPlaceholderData,
  } = useLedgerEntriesQuery(scope, selectTotalCount);

  if (isPending) return <Skeleton className="h-96 w-full rounded-xl" />;

  if (totalCount === 0 && !hasActiveFilters && !isPlaceholderData) return emptyState;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <FilterBar />
      <EntriesResults scope={scope}>{children}</EntriesResults>
    </div>
  );
}
