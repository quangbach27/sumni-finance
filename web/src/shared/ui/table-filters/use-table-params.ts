import { startTransition, useCallback, useMemo, useOptimistic } from 'react';

import { useNavigate, useSearch } from '@tanstack/react-router';

import {
  applyParamsPatch,
  type FilterConfig,
  type FilterPatch,
  getFilterKeys,
  isEmpty,
  pickFilters,
  type TableParamsPatch,
  toPositiveInt,
  type UrlTableParams,
} from './model';

type Search = Record<string, unknown>;

const KEY_SEPARATOR = '|';

/**
 * Filters and pagination of a list, kept in the current route's URL search params.
 * The URL is the only store. Use it through `TableParamsProvider`, which calls it once
 * per table and shares the result.
 *
 * The router applies a URL change asynchronously, inside a transition. So that a click
 * shows on the same frame, each change is also applied optimistically until the
 * navigation has rendered.
 *
 * Every returned value keeps its identity until its data changes, because the provider
 * puts them in a context (see `table-params-context.tsx`).
 */
export function useTableParams({
  config,
  defaultPageSize = 20,
}: {
  config: FilterConfig[];
  defaultPageSize?: number;
}) {
  // Structurally shared by the router: a new object only when the search params change.
  const search = useSearch({ strict: false }) as Search;
  const navigate = useNavigate();

  // Only these keys are read and cleared; other params (pageSize, sort, tab) are left alone.
  // A string, so it is a cheap and stable dependency.
  const filterKeysKey = useMemo(() => config.flatMap(getFilterKeys).join(KEY_SEPARATOR), [config]);

  const urlParams = useMemo<UrlTableParams>(() => {
    const filterKeys = filterKeysKey.split(KEY_SEPARATOR);
    return {
      activeFilters: pickFilters(search, filterKeys),
      page: toPositiveInt(search.page, 1),
      pageSize: toPositiveInt(search.pageSize, defaultPageSize),
    };
  }, [search, filterKeysKey, defaultPageSize]);

  // `params` is `urlParams` itself while nothing is pending.
  const [params, applyOptimistic] = useOptimistic(urlParams, applyParamsPatch);

  const commit = useCallback(
    (optimistic: Omit<TableParamsPatch, 'filterKeys'>, patch: Search, replace: boolean) =>
      startTransition(async () => {
        applyOptimistic({ ...optimistic, filterKeys: filterKeysKey.split(KEY_SEPARATOR) });
        // Resolves once the router has rendered the new location; the optimistic
        // value then hands over to the URL value.
        await navigate({
          to: '.',
          // cast: this hook is shared, so it doesn't know each route's search type
          search: ((prev: Search) => ({ ...prev, ...patch })) as never,
          replace,
        });
      }),
    [applyOptimistic, navigate, filterKeysKey],
  );

  /**
   * The only filter writer: merges `patch` into the URL in one navigation and resets page.
   * `null`, `''` and `[]` remove a key; `null` instead of a patch clears every filter.
   *
   *   setFilters({ status: 'posted' })
   *   setFilters({ fromDate: '2026-12-09', toDate: '2026-12-15' })
   *   setFilters({ categoryUuid: null })
   *   setFilters(null)
   */
  const setFilters = useCallback(
    (patch: FilterPatch | null) => {
      const entries = patch
        ? Object.entries(patch)
        : filterKeysKey.split(KEY_SEPARATOR).map((key) => [key, null] as const);
      commit(
        { filters: patch, page: 1 },
        {
          ...Object.fromEntries(
            entries.map(([key, value]) => [key, isEmpty(value) ? undefined : value]),
          ),
          page: undefined,
        },
        true,
      );
    },
    [commit, filterKeysKey],
  );

  /** Pushes a history entry, so Back steps through pages. Page 1 is left out of the URL. */
  const setPage = useCallback(
    (next: number) => commit({ page: next }, { page: next > 1 ? next : undefined }, false),
    [commit],
  );

  const setPageSize = useCallback(
    (next: number) =>
      commit({ pageSize: next, page: 1 }, { pageSize: next, page: undefined }, true),
    [commit],
  );

  return { params, setFilters, setPage, setPageSize };
}
