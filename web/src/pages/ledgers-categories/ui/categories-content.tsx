import { useSuspenseQuery } from '@tanstack/react-query';
import { ListTree } from 'lucide-react';

import { SuggestedCategoriesButton } from '@/features/create-categories';

import { categoryQueries } from '@/entities/ledgers';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';

import { CategoriesBrowser } from './categories-browser';

export function CategoriesContent() {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());

  if (categories.length > 0) return <CategoriesBrowser />;

  return (
    <Empty className="border py-16">
      <EmptyHeader>
        <EmptyMedia
          variant="icon"
          className="size-16 rounded-full [&_svg:not([class*='size-'])]:size-6"
        >
          <ListTree />
        </EmptyMedia>
        <EmptyTitle className="text-base font-semibold">Chưa có danh mục</EmptyTitle>
        <EmptyDescription>
          Thêm danh mục và thẻ để phân loại các bút toán trong sổ cái.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <SuggestedCategoriesButton />
      </EmptyContent>
    </Empty>
  );
}
