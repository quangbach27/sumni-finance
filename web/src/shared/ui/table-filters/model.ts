import type { ReactNode } from 'react';

import { fromIsoDate, todayInAppZone } from '@/shared/lib/iso-date';
import type { DateRange } from '@/shared/ui/date-range-picker';
import { rangeLabel, rangeShortLabel } from '@/shared/ui/date-range-picker/lib';

export type FilterOption = {
  value: string;
  label: string;
  /** Shown after the label in the desktop dropdown. */
  count?: number;
};

export type CustomFilterProps = {
  value: string | undefined;
  onChange: (value: string) => void;
  /** For the trigger: the bar draws the border and the clear button around it. */
  className: string;
};

export type FilterConfig =
  | {
      type: 'search';
      key: string;
      placeholder?: string;
      /** Shown but not usable, e.g. while the API has no search param. */
      disabled?: boolean;
    }
  | {
      type: 'select';
      key: string;
      label: string;
      options: FilterOption[];
      /** The option that clears the filter; "Tất cả" by default. */
      allLabel?: string;
      allCount?: number;
      /** Shows `allLabel` in the control while unset, for when that is itself a filter. */
      showAllLabel?: boolean;
    }
  /** A control supplied by the feature, e.g. a picker that loads its own options. */
  | {
      type: 'custom';
      key: string;
      label: string;
      render: (props: CustomFilterProps) => ReactNode;
    }
  /** Stored as `fromDate` / `toDate` (`yyyy-MM-dd`). */
  | { type: 'dateRange'; label?: string };

/** `string[]` leaves room for multi-selects (`status=a&status=b`). */
export type FilterValue = string | string[];

/** Applied filters: only keys with a non-empty value. */
export type ActiveFilters = Record<string, FilterValue>;

/** A change to apply. `null`, `''` and `[]` remove the key. */
export type FilterPatch = Record<string, FilterValue | null>;

export const FROM_DATE_KEY = 'fromDate';
export const TO_DATE_KEY = 'toDate';
export const DEFAULT_DATE_RANGE_LABEL = 'Thời gian';

/** The URL keys a config item reads and writes. */
export const getFilterKeys = (filter: FilterConfig) =>
  filter.type === 'dateRange' ? [FROM_DATE_KEY, TO_DATE_KEY] : [filter.key];

export const isEmpty = (value: FilterValue | null | undefined): value is null | undefined | '' =>
  value == null || value.length === 0;

/** The single value of a key; the first one for a multi-value key. */
export const getString = (filters: ActiveFilters, key: string) => {
  const value = filters[key];
  return Array.isArray(value) ? value[0] : value;
};

/** The non-empty values of `keys` from URL search params. */
export function pickFilters(search: Record<string, unknown>, keys: string[]): ActiveFilters {
  const filters: ActiveFilters = {};
  for (const key of keys) {
    const raw = search[key];
    const value = Array.isArray(raw)
      ? raw.map(String).filter(Boolean)
      : raw == null
        ? ''
        : String(raw);
    if (!isEmpty(value)) filters[key] = value;
  }
  return filters;
}

/**
 * `filters` with `patch` applied: `null`, `''` and `[]` remove a key, and a `null` patch
 * removes every key in `filterKeys`. The same rule the URL write follows.
 */
export function applyFilterPatch(
  filters: ActiveFilters,
  patch: FilterPatch | null,
  filterKeys: string[],
): ActiveFilters {
  const next = { ...filters };
  const entries = patch ? Object.entries(patch) : filterKeys.map((key) => [key, null] as const);
  for (const [key, value] of entries) {
    if (isEmpty(value)) delete next[key];
    else next[key] = value;
  }
  return next;
}

/** A table's URL params: applied filters and pagination. */
export type UrlTableParams = { activeFilters: ActiveFilters; page: number; pageSize: number };

export type TableParamsPatch = {
  /** `undefined` leaves filters as they are; `null` clears them all. */
  filters?: FilterPatch | null;
  page?: number;
  pageSize?: number;
  filterKeys: string[];
};

export const applyParamsPatch = (
  state: UrlTableParams,
  { filters, page, pageSize, filterKeys }: TableParamsPatch,
): UrlTableParams => ({
  activeFilters:
    filters === undefined
      ? state.activeFilters
      : applyFilterPatch(state.activeFilters, filters, filterKeys),
  page: page ?? state.page,
  pageSize: pageSize ?? state.pageSize,
});

export const toPositiveInt = (value: unknown, fallback: number) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : fallback;
};

export const getDateRange = (filters: ActiveFilters): DateRange | undefined => {
  const from = getString(filters, FROM_DATE_KEY);
  const to = getString(filters, TO_DATE_KEY);
  return from && to ? { from: fromIsoDate(from), to: fromIsoDate(to) } : undefined;
};

export const getOptionLabel = (
  filter: Extract<FilterConfig, { type: 'select' }>,
  value: string | undefined,
) => filter.options.find((option) => option.value === value)?.label;

export type FilterChip = {
  id: string;
  /** "Danh mục: Vận Hành" */
  label: string;
  /** "Vận Hành" */
  shortLabel: string;
  /** The patch that removes this filter. */
  clear: FilterPatch;
};

/** One chip per applied filter, in config order. Search has no chip. */
export function getFilterChips(config: FilterConfig[], filters: ActiveFilters): FilterChip[] {
  const today = todayInAppZone();

  return config.flatMap((filter): FilterChip[] => {
    switch (filter.type) {
      case 'search':
        return [];
      case 'select': {
        const optionLabel = getOptionLabel(filter, getString(filters, filter.key));
        if (!optionLabel) return [];
        return [
          {
            id: filter.key,
            label: `${filter.label}: ${optionLabel}`,
            shortLabel: optionLabel,
            clear: { [filter.key]: null },
          },
        ];
      }
      case 'custom':
        if (!getString(filters, filter.key)) return [];
        // Only the control itself knows the value's label.
        return [
          {
            id: filter.key,
            label: filter.label,
            shortLabel: filter.label,
            clear: { [filter.key]: null },
          },
        ];
      case 'dateRange': {
        const range = getDateRange(filters);
        if (!range) return [];
        return [
          {
            id: 'dateRange',
            label: rangeLabel(range, today),
            shortLabel: rangeShortLabel(range, today),
            clear: { [FROM_DATE_KEY]: null, [TO_DATE_KEY]: null },
          },
        ];
      }
    }
  });
}
