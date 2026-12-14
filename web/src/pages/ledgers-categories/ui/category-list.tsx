import { useSuspenseQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { ChevronRight } from 'lucide-react';

import { CreateCategoriesButton } from '@/features/create-categories';

import { categoryQueries } from '@/entities/ledgers';

type CategoryListProps = {
  activeUuid?: string;
  onSelect: (uuid: string) => void;
};

export function CategoryList({ activeUuid, onSelect }: CategoryListProps) {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());

  return (
    <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
      <div className="flex items-center justify-between p-5">
        <h2 className="font-semibold">Danh mục</h2>
        <span className="text-muted-foreground text-sm">{categories.length} danh mục</span>
      </div>

      <ul className="border-t">
        {categories.map((category) => {
          const isActive = category.uuid === activeUuid;
          return (
            <li key={category.uuid} className="border-b">
              <button
                type="button"
                aria-current={isActive || undefined}
                onClick={() => onSelect(category.uuid)}
                className={cn(
                  'hover:bg-muted/50 flex w-full items-center justify-between border-l-4 border-transparent px-5 py-4 text-left',
                  isActive && 'border-primary bg-muted',
                )}
              >
                <span className="flex flex-col">
                  <span className="font-semibold">{category.name}</span>
                  <span className="text-muted-foreground text-sm">
                    {category.subCategories.length} thẻ
                  </span>
                </span>
                <ChevronRight className="text-muted-foreground size-4" />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="p-4">
        <CreateCategoriesButton variant="outline" className="w-full" />
      </div>
    </div>
  );
}
