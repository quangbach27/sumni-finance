import { lazy, Suspense } from 'react';

import { Link } from '@tanstack/react-router';

import { CreateFundSourceButton } from '@/features/create-fund-source';

import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Button } from '@/shared/ui/shadcn/button';

import { FundSourceListSkeleton } from './fund-source-list-skeleton';

const FundSourceList = lazy(() =>
  import('./fund-source-list').then((m) => ({ default: m.FundSourceList })),
);

export function FundSourcesPage() {
  return (
    <ContentLayout
      title="Nguồn Quỹ"
      description={
        <p>
          Theo dõi số dư các tài khoản ngân hàng và tiền mặt của bạn. Giao dịch được ghi nhận trong{' '}
          <Button
            render={<Link to="/ledgers" />}
            nativeButton={false}
            variant="link"
            className="h-auto p-0 underline"
          >
            Sổ cái
          </Button>
        </p>
      }
      additionalActions={<CreateFundSourceButton />}
    >
      <Suspense fallback={<FundSourceListSkeleton />}>
        <FundSourceList />
      </Suspense>
    </ContentLayout>
  );
}
