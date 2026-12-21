import type { AuthorizationComponents } from '@/shared/api';

import type { AccessGrant } from '../models/access-grant';

type AccessGrantDto = AuthorizationComponents['schemas']['AccessGrant'];

export function mapAccessGrant(dto: AccessGrantDto): AccessGrant {
  return {
    uuid: dto.uuid,
    userId: dto.user_id,
    resource: dto.resource,
    actions: dto.actions,
    scope: dto.scope ?? null,
    grantedBy: dto.granted_by,
    createdAt: new Date(dto.created_at),
    updatedAt: new Date(dto.updated_at),
  };
}
