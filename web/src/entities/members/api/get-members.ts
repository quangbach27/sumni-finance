import type { paths } from '@/shared/api';
import { client, unwrap } from '@/shared/api';

import { mapMember } from '../mapper/map-member';
import type { MemberPage } from '../models/member';

const PATH = '/api/v1/members' as const;

export type GetMembersQuery = paths[typeof PATH]['get']['parameters']['query'];

export async function getMembers(
  query?: GetMembersQuery,
  signal?: AbortSignal,
): Promise<MemberPage> {
  const data = await unwrap(client.GET(PATH, { params: { query }, signal }));

  return {
    items: data.items.map(mapMember),
    pageInfo: {
      page: data.page_info.page,
      pageSize: data.page_info.page_size,
      totalCount: data.page_info.total_count,
    },
  };
}
