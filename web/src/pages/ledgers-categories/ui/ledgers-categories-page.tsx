import { useSuspenseQuery } from '@tanstack/react-query';
import { ListTree } from 'lucide-react';

import { CreateCategoriesButton, SuggestedCategoriesButton } from '@/features/create-categories';

import { categoryQueries } from '@/entities/ledgers';

import { ContentLayout } from '@/shared/ui/layout/content-layout';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/shadcn/empty';

import { CategoriesBrowser } from './categories-browser';

export function LedgersCategoriesPage() {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());

  return (
    <ContentLayout
      title="Danh mục và thẻ"
      description="Danh mục và thẻ dùng cho mọi kỳ sổ. Đổi tên cập nhật ở các bút toán đã ghi, không làm đổi số tiền hay số dư"
      additionalActions={<CreateCategoriesButton />}
    >
      <div className="mt-6">
        {categories.length === 0 ? (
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
        ) : (
          <CategoriesBrowser />
        )}
      </div>
    </ContentLayout>
  );
}
