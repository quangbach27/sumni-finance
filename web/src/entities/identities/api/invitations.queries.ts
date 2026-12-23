import { queryOptions } from '@tanstack/react-query';

import { getInvitations } from './get-invitations';

const PATH_PREFIX = '/api/v1/invitations' as const;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: () =>
    queryOptions({
      queryKey: queries.lists(),
      queryFn: ({ signal }) => getInvitations(signal),
    }),
};
