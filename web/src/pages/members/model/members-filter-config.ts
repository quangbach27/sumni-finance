import { useMemo } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { memberGroupQueries } from '@/entities/members';

import type { FilterConfig } from '@/shared/ui/table-filters';

import { ACTIVE_LABEL, INACTIVE_LABEL } from './member-status';

const SEARCH_FILTER: FilterConfig = {
  type: 'search',
  key: 'search',
  placeholder: 'Tìm theo tên hoặc tên hay gọi',
};

const STATUS_FILTER: FilterConfig = {
  type: 'select',
  key: 'status',
  label: 'Trạng thái',
  options: [
    { value: 'active', label: ACTIVE_LABEL },
    { value: 'inactive', label: INACTIVE_LABEL },
  ],
};

/** Memoized on the groups: the config feeds the `TableParamsProvider` context. */
export function useMembersFilterConfig(): FilterConfig[] {
  const { data: groups } = useSuspenseQuery(memberGroupQueries.list());

  return useMemo<FilterConfig[]>(
    () => [
      SEARCH_FILTER,
      {
        type: 'select',
        key: 'memberGroupUuid',
        label: 'Nhóm',
        allLabel: 'Tất cả nhóm',
        // Every member has exactly one group.
        allCount: groups.reduce((sum, group) => sum + group.totalMemberCount, 0),
        options: groups.map(({ uuid, displayName, totalMemberCount }) => ({
          value: uuid,
          label: displayName,
          count: totalMemberCount,
        })),
      },
      STATUS_FILTER,
    ],
    [groups],
  );
}
