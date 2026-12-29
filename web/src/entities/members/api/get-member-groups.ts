import { client, unwrap } from '@/shared/api';

import { mapMemberGroup } from '../mapper/map-member-group';
import type { MemberGroup } from '../models/member-group';

export async function getMemberGroups(signal?: AbortSignal): Promise<MemberGroup[]> {
  const data = await unwrap(client.GET('/api/v1/member-groups', { signal }));

  return data.items.map(mapMemberGroup);
}
