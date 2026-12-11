import type { LedgersComponents } from '@/shared/api';

import type { Category } from '../models/category';

type CategoryDto = LedgersComponents['schemas']['Category'];

export function mapCategory(dto: CategoryDto): Category {
  return {
    uuid: dto.uuid,
    name: dto.name,
    description: dto.description,
    subCategories: dto.sub_categories.map((sub) => ({
      uuid: sub.uuid,
      name: sub.name,
      description: sub.description,
    })),
  };
}
