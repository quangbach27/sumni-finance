import type { IdentityComponents } from '@/shared/api';

import type { Organization } from '../models/organization';

type OrganizationDto = IdentityComponents['schemas']['Organization'];

export function mapOrganization(dto: OrganizationDto): Organization {
  return {
    id: dto.id,
    name: dto.name,
    externalId: dto.external_id ?? null,
    createdAt: new Date(dto.created_at),
    updatedAt: new Date(dto.updated_at),
  };
}
