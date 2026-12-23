import type { UpsertCategoriesRequest } from '@/features/create-categories';

import type { Category, SubCategory } from '@/entities/ledgers';

// The API updates name AND description of an item that carries a `uuid`, and an omitted
// description clears it. So the parent's current values are always resent.
const parent = (category: Category) => ({
  uuid: category.uuid,
  name: category.name,
  ...(category.description && { description: category.description }),
});

export function updateCategory(
  category: Category,
  changes: { name: string; description: string },
): UpsertCategoriesRequest {
  return {
    categories: [
      {
        uuid: category.uuid,
        name: changes.name,
        ...(changes.description && { description: changes.description }),
      },
    ],
  };
}

export function renameSubCategory(
  category: Category,
  subCategory: SubCategory,
  name: string,
): UpsertCategoriesRequest {
  return {
    categories: [
      {
        ...parent(category),
        sub_categories: [
          {
            uuid: subCategory.uuid,
            name,
            ...(subCategory.description && { description: subCategory.description }),
          },
        ],
      },
    ],
  };
}

export function addSubCategory(category: Category, name: string): UpsertCategoriesRequest {
  return { categories: [{ ...parent(category), sub_categories: [{ name }] }] };
}
