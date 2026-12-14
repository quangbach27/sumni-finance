import { useCategory } from '../lib/use-category';

import { AddSubCategoryForm } from './add-sub-category-form';
import { SubCategoryRow } from './sub-category-row';

export function CategoryTagList({ categoryUuid }: { categoryUuid: string }) {
  const category = useCategory(categoryUuid);

  if (!category) return null;

  return (
    <div>
      {category.subCategories.length === 0 ? (
        <p className="text-muted-foreground border-b px-5 py-4 text-sm md:px-6">Chưa có thẻ</p>
      ) : (
        <ul>
          {category.subCategories.map((sub) => (
            <SubCategoryRow key={sub.uuid} categoryUuid={categoryUuid} subCategoryUuid={sub.uuid} />
          ))}
        </ul>
      )}
      <AddSubCategoryForm categoryUuid={categoryUuid} />
    </div>
  );
}
