import { useDeferredValue } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { memberQueries } from '@/entities/members';

import { useTableParamsState } from '@/shared/ui/table-filters';
import { TableResults } from '@/shared/ui/table-results';

import { toMembersQuery } from '../model/to-members-query';

import { MembersTable } from './members-table';

export function MembersResults() {
  const params = useTableParamsState();
  // The query follows the deferred params: a filter or page change suspends only the
  // background render, so the current rows stay on screen instead of the skeleton.
  const deferredParams = useDeferredValue(params);
  const { data } = useSuspenseQuery(memberQueries.list(toMembersQuery(deferredParams)));

  return (
    <TableResults
      totalCount={data.pageInfo.totalCount}
      isStale={params !== deferredParams}
      itemLabel="thành viên"
      emptyTitle="Không có thành viên phù hợp"
    >
      <MembersTable members={data.items} />
    </TableResults>
  );
}
