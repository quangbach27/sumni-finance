import { queryOptions } from '@tanstack/react-query';

import { getOrganizationMember } from './get-organization-member';
import {
  getOrganizationMembers,
  type GetOrganizationMembersQuery,
} from './get-organization-members';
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

  members: () => [...queries.all(), 'members'] as const,
  memberList: (query?: GetOrganizationMembersQuery) =>
    queryOptions({
      queryKey: [...queries.members(), query] as const,
      queryFn: ({ signal }) => getOrganizationMembers(query, signal),
    }),
  /** One member by user id. Names rarely change; a removed member is 404, so no retry. */
  member: (userId: string) =>
    queryOptions({
      queryKey: [...queries.members(), 'detail', userId] as const,
      queryFn: ({ signal }) => getOrganizationMember(userId, signal),
      staleTime: 10 * 60 * 1000,
      retry: false,
    }),
};
