import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';

import { CreateFundSourceButton } from '@/features/create-fund-source';

import { fundSourceQueries } from '@/entities/fund-sources';

import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Button } from '@/shared/ui/shadcn/button';

import { FundSourceEmptyState } from './fund-source-empty-state';
import { FundSourceList } from './fund-source-list';

export function FundSourcesPage() {
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  return (
    <ContentLayout
      title="Nguồn Quỹ"
      description={
        <p>
          Theo dõi số dư các tài khoản ngân hàng và tiền mặt của bạn. Giao dịch được ghi nhận trong{' '}
          <Button
            render={<Link to="/ledgers">Sổ cái</Link>}
            nativeButton={false}
            variant="link"
            className="p-0 underline"
          />
        </p>
      }
      additionalContent={<CreateFundSourceButton />}
    >
      {fundSources.length === 0 ? <FundSourceEmptyState /> : <FundSourceList />}
    </ContentLayout>
  );
}
