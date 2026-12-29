import { useMemo } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { getFundSourceShortLabel } from '@/entities/fund-sources';
import { type Category, categoryQueries, ledgerQueries } from '@/entities/ledgers';

import type { FilterConfig } from '@/shared/ui/table-filters';

import { MemberFilter } from '../ui/member-filter';

const SEARCH_FILTER: FilterConfig = {
  type: 'search',
  key: 'search',
  placeholder: 'Tìm theo nội dung hoặc thẻ...',
  // The list API has no search param yet.
  disabled: true,
};

const STATUS_FILTER: FilterConfig = {
  type: 'select',
  key: 'status',
  label: 'Trạng thái',
  options: [
    { value: 'posted', label: 'Đã ghi sổ' },
    { value: 'voided', label: 'Đã hủy' },
  ],
};

const toCategoryFilter = (categories: Category[]): FilterConfig => ({
  type: 'select',
  key: 'categoryUuid',
  label: 'Danh mục',
  // A category also matches the entries of its tags.
  options: categories.map(({ uuid, name }) => ({ value: uuid, label: name })),
});

const MEMBER_FILTER: FilterConfig = {
  type: 'custom',
  key: 'memberUuid',
  label: 'Thành viên',
  render: (props) => <MemberFilter {...props} />,
};

/*
 * The entries table's filters, one hook per scope. Memoized on the data behind the
 * options: the config feeds the `TableParamsProvider` context, and a new array would
 * re-render every consumer.
 */

/** A period's entries: filter by one of its fund sources. */
export function usePeriodFilterConfig(periodUuid: string): FilterConfig[] {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const {
    data: { statements },
  } = useSuspenseQuery(ledgerQueries.detail(periodUuid));

  return useMemo<FilterConfig[]>(
    () => [
      SEARCH_FILTER,
      {
        type: 'select',
        key: 'fundSourceUuid',
        label: 'Nguồn quỹ',
        // Only the period's fund sources can have entries in it.
        options: statements.map(({ fundSource }) => ({
          value: fundSource.uuid,
          label: getFundSourceShortLabel(fundSource),
        })),
      },
      STATUS_FILTER,
      toCategoryFilter(categories),
      MEMBER_FILTER,
    ],
    [categories, statements],
  );
}

/** A fund source's entries across periods: filter by date range. */
export function useFundSourceFilterConfig(): FilterConfig[] {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());

  return useMemo<FilterConfig[]>(
    () => [
      SEARCH_FILTER,
      { type: 'dateRange', label: 'Thời gian' },
      STATUS_FILTER,
      toCategoryFilter(categories),
      MEMBER_FILTER,
    ],
    [categories],
  );
}
