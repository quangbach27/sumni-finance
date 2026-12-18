import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { ListTreeIcon, Pencil } from 'lucide-react';

import { LedgerEntriesList, LedgersEntriesTable } from '@/features/ledger-entries-list';

import { ledgerQueries } from '@/entities/ledgers';

import { formatDate } from '@/shared/lib/format-date';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { PeriodStatusBadge } from '@/shared/ui/ledger-period-overview';
import { Button } from '@/shared/ui/shadcn/button';

import { EntriesEmptyState } from './entries-empty-state';

const route = getRouteApi('/_app/ledgers_/$uuid/entries/');

export function LedgersEntriesPage() {
  const { uuid: periodUuid } = route.useParams();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));

  return (
    <ContentLayout
      className="shrink-0 pb-0 md:pb-0"
      title={
        <span className="flex flex-wrap items-center gap-3">
          Bút toán {period.name}
          <PeriodStatusBadge status={period.status} />
        </span>
      }
      description={
        <p>
          {formatDate(period.openDate)} – {formatDate(period.closeDate)} ·{' '}
          {period.statements.length} nguồn quỹ
        </p>
      }
      additionalContent={
        <div className="space-x-2">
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

          {period.status === 'opened' && (
            <Button
              size="lg"
              nativeButton={false}
              render={<Link to="/ledgers/$uuid/entries/new" params={{ uuid: periodUuid }} />}
            >
              <Pencil data-icon="inline-start" />
              Ghi bút toán
            </Button>
          )}
        </div>
      }
    >
      {/* One viewport tall: the page scrolls until the filter bar reaches the top, then the rows scroll. */}
      <div className="mt-2 flex h-[100cqh] flex-col py-4 md:py-6">
        <LedgerEntriesList
          scope={{ kind: 'period', periodUuid }}
          emptyState={<EntriesEmptyState periodUuid={periodUuid} />}
        >
          <LedgersEntriesTable scope={{ kind: 'period', periodUuid }} />
        </LedgerEntriesList>
      </div>
    </ContentLayout>
  );
}
