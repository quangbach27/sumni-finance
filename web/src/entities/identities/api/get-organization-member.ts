import { client, unwrap } from '@/shared/api';

import { mapOrganizationMember } from '../mapper/map-organization-member';
import type { OrganizationMember } from '../models/organization-member';

const PATH = '/api/v1/organization-members/{user_id}' as const;

/** One member of the caller's organization. Any role; 404 when the user is not a member. */
export async function getOrganizationMember(
  userId: string,
  signal?: AbortSignal,
): Promise<OrganizationMember> {
  const data = await unwrap(client.GET(PATH, { params: { path: { user_id: userId } }, signal }));

  return mapOrganizationMember(data);
}
