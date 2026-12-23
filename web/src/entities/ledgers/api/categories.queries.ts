import { queryOptions } from '@tanstack/react-query';

import { getCategories } from './get-categories';

const PATH_PREFIX = '/api/v1/categories' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: () =>
    queryOptions({
      queryKey: queries.lists(),
      queryFn: ({ signal }) => getCategories(signal),
    }),
};
