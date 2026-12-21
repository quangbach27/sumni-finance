import { client, unwrap } from '@/shared/api';

import { mapOrganization } from '../mapper/map-organization';
import type { Organization } from '../models/organization';

const PATH = '/api/v1/organizations' as const;

export async function getOrganizations(signal?: AbortSignal): Promise<Organization[]> {
  const data = await unwrap(client.GET(PATH, { signal }));

  return data.items.map(mapOrganization);
}
