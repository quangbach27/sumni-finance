import { lazy, Suspense } from 'react';

import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { ListTreeIcon, Pencil } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { formatDate } from '@/shared/lib/format-date';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { PeriodStatusBadge } from '@/shared/ui/ledger-period-overview';
import { Button } from '@/shared/ui/shadcn/button';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import { TableResultsSkeleton } from '@/shared/ui/table-results-skeleton';

const PeriodEntries = lazy(() =>
  import('./period-entries').then((m) => ({ default: m.PeriodEntries })),
);

const route = getRouteApi('/_app/ledgers_/$uuid/entries/');

export function LedgersEntriesPage() {
  const { uuid: periodUuid } = route.useParams();
  // Not a suspense query, so the page shows before the period arrives. A failed load is
  // thrown to the route's error screen by the list below.
  const { data: period } = useQuery(ledgerQueries.detail(periodUuid));

  return (
    <ContentLayout
      className="shrink-0 pb-0 md:pb-0"
      title={
        period ? (
          <span className="flex flex-wrap items-center gap-3">
            Bút toán {period.name}
            <PeriodStatusBadge status={period.status} />
          </span>
        ) : (
          <Skeleton className="h-8 w-56 md:h-10" />
        )
      }
      description={
        period ? (
          <p>
            {formatDate(period.openDate)} – {formatDate(period.closeDate)} ·{' '}
            {period.statements.length} nguồn quỹ
          </p>
        ) : (
          <Skeleton className="mt-1 h-5 w-48" />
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

          {period?.status === 'opened' && (
            <Button
              size="lg"
              nativeButton={false}
              render={<Link to="/ledgers/$uuid/entries/new" params={{ uuid: periodUuid }} />}
            >
              <Pencil data-icon="inline-start" />
              Ghi bút toán
            </Button>
          )}
        </>
      }
    >
      {/* One viewport tall: the page scrolls until the filter bar reaches the top, then the rows scroll. */}
      <div className="mt-2 flex h-[100cqh] flex-col py-4 md:py-2">
        <Suspense fallback={<TableResultsSkeleton />}>
          <PeriodEntries periodUuid={periodUuid} />
        </Suspense>
      </div>
    </ContentLayout>
  );
}
