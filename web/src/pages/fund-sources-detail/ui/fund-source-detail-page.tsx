import { lazy, Suspense } from 'react';

import { useQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';

import { canCreateVietQr, type FundSource, fundSourceQueries } from '@/entities/fund-sources';

import { maskExceptLast } from '@/shared/lib/mask-value';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import { TableResultsSkeleton } from '@/shared/ui/table-results-skeleton';

import { FundSourceBalanceCard } from './fund-source-balance-card';
import { FundSourceBalanceCardSkeleton } from './fund-source-balance-card-skeleton';
import { VietQrButton } from './vietqr-button';

const FundSourceEntries = lazy(() =>
  import('./fund-source-entries').then((m) => ({ default: m.FundSourceEntries })),
);

const route = getRouteApi('/_app/fund-sources_/$uuid');

/** "Techcombank · •••• 7316 · Chủ sở hữu Bui Quang Bach", or "Tiền mặt · Chủ sở hữu …". */
const getDescription = ({ type, details }: FundSource) =>
  [
    type === 'bank' ? details.bankShortName : 'Tiền mặt',
    maskExceptLast(details.accountNumber, { maskChar: '•' }),
    `Chủ sở hữu ${details.ownerName}`,
  ]
    .filter(Boolean)
    .join(' · ');

export function FundSourceDetailPage() {
  const { uuid } = route.useParams();
  // Not a suspense query, so the page shows before the fund source arrives. A failed load
  // is thrown to the route's error screen by the balance card below.
  const { data: fundSource } = useQuery(fundSourceQueries.detail(uuid));

  return (
    <ContentLayout
      className="shrink-0 pb-0 md:pb-0"
      title={fundSource ? fundSource.name : <Skeleton className="h-8 w-56 md:h-10" />}
      description={fundSource ? getDescription(fundSource) : <Skeleton className="mt-1 h-5 w-64" />}
      additionalActions={
        fundSource && canCreateVietQr(fundSource) && <VietQrButton fundSource={fundSource} />
      }
    >
      <Suspense fallback={<FundSourceBalanceCardSkeleton />}>
        <FundSourceBalanceCard fundSourceUuid={uuid} className="mt-6" />
      </Suspense>
      {/* One viewport tall: the page scrolls until the filter bar reaches the top, then the rows scroll. */}
      <div className="flex h-[100cqh] flex-col py-4">
        <Suspense fallback={<TableResultsSkeleton />}>
          <FundSourceEntries fundSourceUuid={uuid} />
        </Suspense>
      </div>
    </ContentLayout>
  );
}
