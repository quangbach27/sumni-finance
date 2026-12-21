import type { IdentityComponents } from '@/shared/api';

import type { OrganizationMember } from '../models/organization-member';

type OrganizationMemberDto = IdentityComponents['schemas']['OrganizationMember'];

export function mapOrganizationMember(dto: OrganizationMemberDto): OrganizationMember {
  const firstName = dto.first_name ?? null;
  const lastName = dto.last_name ?? null;
  const fullName = [firstName, lastName].filter(Boolean).join(' ');

  return {
    userId: dto.user_id,
    email: dto.email,
    firstName,
    lastName,
    displayName: fullName || dto.email,
    profilePictureUrl: dto.profile_picture_url ?? null,
    role: dto.role,
  };
}
