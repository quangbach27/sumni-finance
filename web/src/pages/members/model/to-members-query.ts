import type { memberQueries } from '@/entities/members';

import { getString, type TableParamsState } from '@/shared/ui/table-filters';

type MembersQuery = NonNullable<Parameters<typeof memberQueries.list>[0]>;

/** Table params -> list API query. Without a status, active and inactive members are listed. */
export function toMembersQuery({
  activeFilters,
  page,
  pageSize,
}: Pick<TableParamsState, 'activeFilters' | 'page' | 'pageSize'>): MembersQuery {
  const status = getString(activeFilters, 'status');

  return {
    search: getString(activeFilters, 'search'),
    member_group_uuid: getString(activeFilters, 'memberGroupUuid'),
    active: status ? status === 'active' : undefined,
    page,
    page_size: pageSize,
  };
}
