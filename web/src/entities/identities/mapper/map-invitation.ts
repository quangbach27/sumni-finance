import type { IdentityComponents } from '@/shared/api';

import type { Invitation } from '../models/invitation';

type InvitationDto = IdentityComponents['schemas']['Invitation'];

export function mapInvitation(dto: InvitationDto): Invitation {
  return {
    id: dto.id,
    email: dto.email,
    state: dto.state,
    role: dto.role,
    createdAt: new Date(dto.created_at),
    expiresAt: new Date(dto.expires_at),
  };
}
