import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { getMember } from './get-member';
import { getMembers, type GetMembersQuery } from './get-members';

const PATH_PREFIX = '/api/v1/members' as const;

const INFINITE_PAGE_SIZE = 10;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: (query?: GetMembersQuery) =>
    queryOptions({
      queryKey: [...queries.lists(), query] as const,
      queryFn: ({ signal }) => getMembers(query, signal),
    }),

  /** The same list, loaded 10 members at a time. */
  infiniteList: (query?: Omit<NonNullable<GetMembersQuery>, 'page' | 'page_size'>) =>
    infiniteQueryOptions({
      queryKey: [...queries.lists(), 'infinite', query] as const,
      queryFn: ({ pageParam, signal }) =>
        getMembers({ ...query, page: pageParam, page_size: INFINITE_PAGE_SIZE }, signal),
      initialPageParam: 1,
      getNextPageParam: ({ pageInfo: { page, pageSize, totalCount } }) =>
        page * pageSize < totalCount ? page + 1 : undefined,
    }),

  details: () => [...queries.all(), 'detail'] as const,
  detail: (uuid: string) =>
    queryOptions({
      queryKey: [...queries.details(), uuid] as const,
      queryFn: ({ signal }) => getMember(uuid, signal),
    }),
};
