import type { CreateCategoriesSchema } from '../model/schema';

import type { UpsertCategoriesRequest } from './use-upsert-categories';

export function toUpsertCategoriesRequest(input: CreateCategoriesSchema): UpsertCategoriesRequest {
  return {
    categories: input.rows.map((row) => ({
      name: row.name,
      ...(row.description && { description: row.description }),
      sub_categories: row.tags.map((name) => ({ name })),
    })),
  };
}
