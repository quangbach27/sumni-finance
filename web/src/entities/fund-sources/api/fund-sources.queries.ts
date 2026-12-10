import { queryOptions } from '@tanstack/react-query';

import { getFundSource } from './get-fund-source';
import { type GetFundSourceQuery, getFundSources } from './get-fund-sources';

const PATH_PREFIX = '/api/v1/fund-sources' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: (query?: GetFundSourceQuery) =>
    queryOptions({
      queryKey: [...queries.lists(), query] as const,
      queryFn: ({ signal }) => getFundSources(query, signal),
    }),

  details: () => [...queries.all(), 'details'] as const,
  detail: (fundSourceUuid: string) =>
    queryOptions({
      queryKey: [...queries.details(), fundSourceUuid] as const,
      queryFn: ({ signal }) => getFundSource(fundSourceUuid, signal),
    }),
};
