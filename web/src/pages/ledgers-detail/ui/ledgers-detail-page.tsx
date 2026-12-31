import { lazy, Suspense } from 'react';

import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { BookOpenIcon, ListTreeIcon, Pencil } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { formatDayMonth } from '@/shared/lib/format-date';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Button } from '@/shared/ui/shadcn/button';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';

import { PeriodFundSourcesTableSkeleton } from './period-fund-sources-table-skeleton';
import { PeriodStepsSkeleton } from './period-steps-skeleton';

const PeriodSteps = lazy(() => import('./period-steps').then((m) => ({ default: m.PeriodSteps })));

const PeriodFundSourcesTable = lazy(() =>
  import('./period-fund-sources-table').then((m) => ({
    default: m.PeriodFundSourcesTable,
  })),
);

const route = getRouteApi('/_app/ledgers_/$uuid/');

export function LedgerDetailsPage() {
  const { uuid } = route.useParams();
  // Not a suspense query, so the page shows before the period arrives. A failed load is
  // thrown to the route's error screen by the sections below.
  const { data: period } = useQuery(ledgerQueries.detail(uuid));

  return (
    <ContentLayout
      title={period ? period.name : <Skeleton className="h-8 w-56 md:h-10" />}
      description={
        period ? (
          <p>
            {formatDayMonth(period.openDate)} – {formatDayMonth(period.closeDate)}
          </p>
        ) : (
          <Skeleton className="mt-1 h-5 w-32" />
        )
      }
      additionalActions={
        <>
          <Button
            render={
              <Link to="/ledgers/categories">
                <ListTreeIcon data-icon="inline-start" />
                Danh mục
              </Link>
            }
            nativeButton={false}
            variant="outline"
            size="lg"
          />
          <Button
            size="lg"
            variant="outline"
            nativeButton={false}
            render={<Link to="/ledgers/$uuid/entries" params={{ uuid }} />}
          >
            <BookOpenIcon data-icon="inline-start" />
            Tất cả bút toán
          </Button>
          {period?.status === 'opened' && (
            <Button
              size="lg"
              nativeButton={false}
              render={<Link to="/ledgers/$uuid/entries/new" params={{ uuid }} />}
            >
              <Pencil data-icon="inline-start" />
              Ghi bút toán
            </Button>
          )}
        </>
      }
    >
      <div className="mt-6">
        <Suspense fallback={<PeriodStepsSkeleton />}>
          <PeriodSteps periodUuid={uuid} />
        </Suspense>
      </div>
      <Suspense fallback={<PeriodFundSourcesTableSkeleton />}>
        <PeriodFundSourcesTable periodUuid={uuid} />
      </Suspense>
    </ContentLayout>
  );
}
