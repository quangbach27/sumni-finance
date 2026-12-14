import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';

import { CreateCategoriesButton } from '@/features/create-categories';

import { categoryQueries } from '@/entities/ledgers';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/shadcn/collapsible';

import { CategoryTagList } from './category-tag-list';
import { EditCategoryButton } from './edit-category-button';

export function CategoryAccordion() {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());

  return (
    <div className="flex flex-col gap-4">
      {categories.map((category) => (
        <Collapsible
          key={category.uuid}
          className="bg-card overflow-hidden rounded-2xl border shadow-sm"
        >
          <CollapsibleTrigger className="group flex w-full items-center justify-between p-5 text-left">
            <span className="flex flex-col">
              <span className="text-lg font-semibold">{category.name}</span>
              <span className="text-muted-foreground text-sm">
                {category.subCategories.length} thẻ
              </span>
            </span>
            <ChevronDown className="text-muted-foreground size-5 transition-transform group-data-panel-open:rotate-180" />
          </CollapsibleTrigger>

          <CollapsibleContent>
            <div className="flex items-center justify-between gap-3 border-t px-5 py-4">
              <p className="text-muted-foreground">{category.description ?? 'Chưa có mô tả'}</p>
              <EditCategoryButton categoryUuid={category.uuid} />
            </div>
            <div className="border-t">
              <CategoryTagList categoryUuid={category.uuid} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      ))}

      <CreateCategoriesButton variant="outline" className="w-full" />
    </div>
  );
}
