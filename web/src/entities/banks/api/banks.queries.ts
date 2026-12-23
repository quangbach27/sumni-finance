import { queryOptions } from '@tanstack/react-query';

import { getBanks } from './get-banks';

const PATH_PREFIX = 'https://api.vietqr.io' as const;
export const queries = {
  all: () => [PATH_PREFIX],
  lists: () => [...queries.all(), 'lists'],
  list: () =>
    queryOptions({
      queryKey: queries.lists(),
      queryFn: ({ signal }) => getBanks(signal),
      staleTime: 24 * 60 * 60 * 1000, // bank list rarely changes
      gcTime: 7 * 24 * 60 * 60 * 1000,
    }),
};
