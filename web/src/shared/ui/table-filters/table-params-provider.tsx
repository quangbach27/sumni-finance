import { type ReactNode, useMemo } from 'react';

import type { FilterConfig } from './model';
import {
  type TableParamsActions,
  TableParamsActionsContext,
  type TableParamsState,
  TableParamsStateContext,
} from './table-params-context';
import { useTableParams } from './use-table-params';

type TableParamsProviderProps = {
  /**
   * The table's filters. Keep it referentially stable (a module constant, or `useMemo`
   * on the data behind the options); a new array re-renders every state consumer.
   * The route's `validateSearch` must declare the same keys.
   */
  config: FilterConfig[];
  defaultPageSize?: number;
  children: ReactNode;
};

/**
 * One per table: filters and pagination from the URL, shared with the table's subtree.
 * State and actions are separate contexts, each memoized, so components that only call
 * actions never re-render on a filter or page change.
 */
export function TableParamsProvider({
  config,
  defaultPageSize,
  children,
}: TableParamsProviderProps) {
  const { params, setFilters, setPage, setPageSize } = useTableParams({ config, defaultPageSize });

  // `params` keeps its identity until the URL (or an optimistic patch) changes.
  const state = useMemo<TableParamsState>(
    () => ({
      config,
      activeFilters: params.activeFilters,
      hasActiveFilters: Object.keys(params.activeFilters).length > 0,
      page: params.page,
      pageSize: params.pageSize,
    }),
    [config, params],
  );

  // The setters are stable, so this value never changes in practice.
  const actions = useMemo<TableParamsActions>(
    () => ({ setFilters, setPage, setPageSize }),
    [setFilters, setPage, setPageSize],
  );

  return (
    <TableParamsActionsContext value={actions}>
      <TableParamsStateContext value={state}>{children}</TableParamsStateContext>
    </TableParamsActionsContext>
  );
}
