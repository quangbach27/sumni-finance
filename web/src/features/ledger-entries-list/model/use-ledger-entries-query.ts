import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { type LedgerEntryPage, ledgerEntryQueries } from '@/entities/ledgers';

import { useTableParamsState } from '@/shared/ui/table-filters';

import type { EntriesScope } from './entries-scope';
import { toListQuery } from './to-list-query';

/**
 * This table's query: the scope's entries for the enclosing `TableParamsProvider`'s
 * filters and page. Every caller with the same params shares one request.
 *
 * Pass `select` as a module-level function, so the caller re-renders only when the
 * selected part changes.
 */
export function useLedgerEntriesQuery<T = LedgerEntryPage>(
  scope: EntriesScope,
  select?: (page: LedgerEntryPage) => T,
) {
  const { activeFilters, page, pageSize } = useTableParamsState();

  // Not suspense: a filter change would suspend the router's transition and freeze the bar.
  // The previous page stays on screen while the next one loads.
  return useQuery({
    ...ledgerEntryQueries.list(toListQuery(scope, { activeFilters, page, pageSize })),
    placeholderData: keepPreviousData,
    select,
  });
}
