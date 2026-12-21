import { client, unwrap } from '@/shared/api';

import { mapAccessGrant } from '../mapper/map-access-grant';
import type { AccessGrant, GrantResource } from '../models/access-grant';

const PATH = '/api/v1/access-grants' as const;

export type GetAccessGrantsQuery = {
  userId?: string;
  resource?: GrantResource;
  /** Only grants scoped exactly to this "resource/id". */
  scope?: string;
};

export async function getAccessGrants(
  query?: GetAccessGrantsQuery,
  signal?: AbortSignal,
): Promise<AccessGrant[]> {
  const data = await unwrap(
    client.GET(PATH, {
      params: {
        query: query && {
          user_id: query.userId,
          resource: query.resource,
          scope: query.scope,
        },
      },
      signal,
    }),
  );

  return data.items.map(mapAccessGrant);
}
