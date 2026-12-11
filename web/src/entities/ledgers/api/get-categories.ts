import { client, unwrap } from '@/shared/api';

import { mapCategory } from '../mapper/map-category';
import type { Category } from '../models/category';

export async function getCategories(signal?: AbortSignal): Promise<Category[]> {
  const data = await unwrap(client.GET('/api/v1/categories', { signal }));

  return data.items.map(mapCategory);
}
