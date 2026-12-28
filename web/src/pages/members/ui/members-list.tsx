import { Suspense } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { type MemberGroup, memberGroupQueries } from '@/entities/members';

import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import { FilterBar, TableParamsProvider } from '@/shared/ui/table-filters';

import { useMembersFilterConfig } from '../model/members-filter-config';

import { MembersEmptyState } from './members-empty-state';
import { MembersResults } from './members-results';

const DEFAULT_PAGE_SIZE = 20;

// Every member has a group, so the group counts tell whether there is any member.
const selectHasMembers = (groups: MemberGroup[]) =>
  groups.some((group) => group.totalMemberCount > 0);

/** The org's members: filter bar, rows and pagination. */
export function MembersList() {
  const config = useMembersFilterConfig();
  const { data: hasMembers } = useSuspenseQuery({
    ...memberGroupQueries.list(),
    select: selectHasMembers,
  });

  if (!hasMembers) return <MembersEmptyState />;

  return (
    <TableParamsProvider config={config} defaultPageSize={DEFAULT_PAGE_SIZE}>
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        {/* Outside the boundary, so it stays usable while the rows load. */}
        <FilterBar />
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <MembersResults />
        </Suspense>
      </div>
    </TableParamsProvider>
  );
}
