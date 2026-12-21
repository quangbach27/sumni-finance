import { queryOptions } from '@tanstack/react-query';

import { getOrganizations } from './get-organizations';

const PATH_PREFIX = '/api/v1/organizations' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: () =>
    queryOptions({
      queryKey: queries.lists(),
      queryFn: ({ signal }) => getOrganizations(signal),
    }),
};
