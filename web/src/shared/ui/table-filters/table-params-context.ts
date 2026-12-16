import { createContext, useContext } from 'react';

import type { ActiveFilters, FilterConfig, FilterPatch } from './model';

export type TableParamsState = {
  /** This table's filters and their options. */
  config: FilterConfig[];
  activeFilters: ActiveFilters;
  hasActiveFilters: boolean;
  page: number;
  pageSize: number;
};

export type TableParamsActions = {
  /** `null`, `''` and `[]` remove a key; `null` instead of a patch clears every filter. */
  setFilters: (patch: FilterPatch | null) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
};

export const TableParamsStateContext = createContext<TableParamsState | null>(null);
export const TableParamsActionsContext = createContext<TableParamsActions | null>(null);

export function useTableParamsState() {
  const value = useContext(TableParamsStateContext);
  if (!value) throw new Error('useTableParamsState must be used within TableParamsProvider');
  return value;
}

export function useTableParamsActions() {
  const value = useContext(TableParamsActionsContext);
  if (!value) throw new Error('useTableParamsActions must be used within TableParamsProvider');
  return value;
}
