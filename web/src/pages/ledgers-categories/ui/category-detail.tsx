import { Badge } from '@/shared/ui/shadcn/badge';

import { useCategory } from '../lib/use-category';

import { CategoryTagList } from './category-tag-list';
import { EditCategoryButton } from './edit-category-button';

type CategoryDetailProps = {
  categoryUuid: string;
};

export function CategoryDetail({ categoryUuid }: CategoryDetailProps) {
  const category = useCategory(categoryUuid);

  if (!category) return null;

  return (
    <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
      <div className="flex flex-col gap-2 p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <h2 className="truncate text-2xl font-bold">{category.name}</h2>
            <EditCategoryButton categoryUuid={categoryUuid} />
          </div>
          <Badge variant="outline">{category.subCategories.length} thẻ</Badge>
        </div>
        {category.description && <p className="text-muted-foreground">{category.description}</p>}
      </div>

      <div className="bg-muted/50 border-y px-6 py-3 text-sm font-medium">Thẻ (danh mục con)</div>

      <CategoryTagList categoryUuid={categoryUuid} />
    </div>
  );
}
