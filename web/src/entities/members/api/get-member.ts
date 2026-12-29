import { client, unwrap } from '@/shared/api';

import { mapMember } from '../mapper/map-member';
import type { Member } from '../models/member';

export async function getMember(uuid: string, signal?: AbortSignal): Promise<Member> {
  const data = await unwrap(
    client.GET('/api/v1/members/{member_uuid}', {
      params: { path: { member_uuid: uuid } },
      signal,
    }),
  );

  return mapMember(data.member);
}
