import { queryOptions } from '@tanstack/react-query';

import { getMemberGroups } from './get-member-groups';

const PATH_PREFIX = '/api/v1/member-groups' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: () =>
    queryOptions({
      queryKey: queries.lists(),
      queryFn: ({ signal }) => getMemberGroups(signal),
    }),
};
