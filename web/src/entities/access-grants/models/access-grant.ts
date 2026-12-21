import type { AuthorizationComponents } from '@/shared/api';

export type GrantResource = AuthorizationComponents['schemas']['Resource'];
export type GrantAction = AuthorizationComponents['schemas']['Action'];

export type AccessGrant = {
  uuid: string;
  userId: string;
  resource: GrantResource;
  actions: GrantAction[];
  /** "resource/id", e.g. "fund_source/123"; null when the grant is not scoped. */
  scope: string | null;
  grantedBy: string;
  createdAt: Date;
  updatedAt: Date;
};
