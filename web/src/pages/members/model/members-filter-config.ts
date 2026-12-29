import { useMemo } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';

import { type MemberGroup, memberGroupQueries } from '@/entities/members';

import type { FilterConfig } from '@/shared/ui/table-filters';

import { ACTIVE_LABEL, INACTIVE_LABEL } from './member-status';

const route = getRouteApi('/_app/members');

const SEARCH_FILTER: FilterConfig = {
  type: 'search',
  key: 'search',
  placeholder: 'Tìm theo tên hoặc tên hay gọi',
};

const STATUS_FILTER: FilterConfig = {
  type: 'select',
  key: 'status',
  label: 'Trạng thái',
  // Active members are the default, so that option is the one without a value.
  allLabel: ACTIVE_LABEL,
  showAllLabel: true,
  options: [
    { value: 'inactive', label: INACTIVE_LABEL },
    { value: 'all', label: 'Tất cả' },
  ],
};

/** The group's number of members with the status. */
function getMemberCount(group: MemberGroup, status: 'inactive' | 'all' | undefined) {
  if (status === 'all') return group.totalMemberCount;
  if (status === 'inactive') return group.totalMemberCount - group.memberCount;
  return group.memberCount;
}

/** Memoized on the groups and the status: the config feeds the `TableParamsProvider` context. */
export function useMembersFilterConfig(): FilterConfig[] {
  const { data: groups } = useSuspenseQuery(memberGroupQueries.list());
  const status = route.useSearch({ select: (search) => search.status });

  return useMemo<FilterConfig[]>(
    () => [
      SEARCH_FILTER,
      {
        type: 'select',
        key: 'memberGroupUuid',
        label: 'Nhóm',
        allLabel: 'Tất cả nhóm',
        // Every member has exactly one group.
        allCount: groups.reduce((sum, group) => sum + getMemberCount(group, status), 0),
        options: groups.map((group) => ({
          value: group.uuid,
          label: group.displayName,
          count: getMemberCount(group, status),
        })),
      },
      STATUS_FILTER,
    ],
    [groups, status],
  );
}
