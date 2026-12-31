import { lazy, Suspense } from 'react';

import { CreateCategoriesButton } from '@/features/create-categories';

import { ContentLayout } from '@/shared/ui/layout/content-layout';

import { CategoriesContentSkeleton } from './categories-content-skeleton';

const CategoriesContent = lazy(() =>
  import('./categories-content').then((m) => ({ default: m.CategoriesContent })),
);

export function LedgersCategoriesPage() {
  return (
    <ContentLayout
      title="Danh mục và thẻ"
      description="Danh mục và thẻ dùng cho mọi kỳ sổ. Đổi tên cập nhật ở các bút toán đã ghi, không làm đổi số tiền hay số dư"
      additionalActions={<CreateCategoriesButton />}
    >
      <div className="mt-6">
        <Suspense fallback={<CategoriesContentSkeleton />}>
          <CategoriesContent />
        </Suspense>
      </div>
    </ContentLayout>
  );
}
