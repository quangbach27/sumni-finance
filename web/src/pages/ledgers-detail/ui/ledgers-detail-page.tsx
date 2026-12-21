import { lazy, Suspense } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { BookOpenIcon, ListTreeIcon, Pencil } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { formatDayMonth } from '@/shared/lib/format-date';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { Button } from '@/shared/ui/shadcn/button';

import { PeriodSteps } from './period-steps';

const PeriodFundSourcesTable = lazy(() =>
  import('./period-fund-sources-table').then((m) => ({
    default: m.PeriodFundSourcesTable,
  })),
);

const route = getRouteApi('/_app/ledgers_/$uuid/');

export function LedgerDetailsPage() {
  const { uuid } = route.useParams();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(uuid));

  return (
    <ContentLayout
      title={period.name}
      description={
        <p>
          {formatDayMonth(period.openDate)} – {formatDayMonth(period.closeDate)}
        </p>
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
          {period.status === 'opened' && (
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
        <PeriodSteps periodUuid={uuid} />
      </div>
      {period.status === 'opened' && (
        <div className="mt-8">
          <Suspense fallback={null}>
            <PeriodFundSourcesTable periodUuid={uuid} />
          </Suspense>
        </div>
      )}
    </ContentLayout>
  );
}
