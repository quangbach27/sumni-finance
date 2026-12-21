import type { MemberRole } from './organization-member';

export type InvitationState = 'pending' | 'accepted' | 'expired' | 'revoked';

export type Invitation = {
  id: string;
  email: string;
  state: InvitationState;
  role: MemberRole;
  createdAt: Date;
  expiresAt: Date;
};
