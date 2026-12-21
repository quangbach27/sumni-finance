import { client, unwrap } from '@/shared/api';

import { mapOrganizationMember } from '../mapper/map-organization-member';
import type { MemberRole, OrganizationMember } from '../models/organization-member';

const PATH = '/api/v1/organization-members' as const;

export type GetOrganizationMembersQuery = {
  role?: MemberRole;
};

/** Members of the caller's organization. Admin only. */
export async function getOrganizationMembers(
  query?: GetOrganizationMembersQuery,
  signal?: AbortSignal,
): Promise<OrganizationMember[]> {
  const data = await unwrap(client.GET(PATH, { params: { query }, signal }));

  return data.items.map(mapOrganizationMember);
}
