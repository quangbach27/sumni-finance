import { queryOptions } from '@tanstack/react-query';

import { getMembers, type GetMembersQuery } from './get-members';

const PATH_PREFIX = '/api/v1/members' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: (query?: GetMembersQuery) =>
    queryOptions({
      queryKey: [...queries.lists(), query] as const,
      queryFn: ({ signal }) => getMembers(query, signal),
    }),
};
