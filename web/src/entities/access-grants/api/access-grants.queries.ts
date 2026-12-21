import { queryOptions } from '@tanstack/react-query';

import { getAccessGrants, type GetAccessGrantsQuery } from './get-access-grants';

const PATH_PREFIX = '/api/v1/access-grants' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: (query?: GetAccessGrantsQuery) =>
    queryOptions({
      queryKey: [...queries.lists(), query] as const,
      queryFn: ({ signal }) => getAccessGrants(query, signal),
    }),
};
