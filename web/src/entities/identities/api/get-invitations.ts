import { client, unwrap } from '@/shared/api';

import { mapInvitation } from '../mapper/map-invitation';
import type { Invitation } from '../models/invitation';

/** Every invitation of the caller's organization, newest first. Admin only. */
export async function getInvitations(signal?: AbortSignal): Promise<Invitation[]> {
  const data = await unwrap(client.GET('/api/v1/invitations', { signal }));

  return data.items.map(mapInvitation);
}
