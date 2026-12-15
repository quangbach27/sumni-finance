import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { FileSpreadsheetIcon, PlusIcon } from 'lucide-react';

import { ledgerEntryQueries, ledgerQueries } from '@/entities/ledgers';

import { formatDate } from '@/shared/lib/format-date';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { PeriodStatusBadge } from '@/shared/ui/ledger-period-overview';
import { Button } from '@/shared/ui/shadcn/button';
import { Card } from '@/shared/ui/shadcn/card';

import { EntriesEmptyState } from './entries-empty-state';

const route = getRouteApi('/_app/ledgers_/$uuid/entries/');

export function LedgersEntriesPage() {
  const { uuid: periodUuid } = route.useParams();
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const {
    data: { items: entries = [] },
  } = useSuspenseQuery(ledgerEntryQueries.list({ ledger_period_uuid: periodUuid }));

  return (
    <ContentLayout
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
        <div className="flex shrink-0 items-center gap-2">
          {/* No export endpoint yet. */}
          <Button size="lg" variant="outline" disabled>
            <FileSpreadsheetIcon data-icon="inline-start" />
            Xuất Excel
          </Button>
          {/* Entries can only be posted while the period is open. */}
          {period.status === 'opened' && (
            <Button
              size="lg"
              nativeButton={false}
              render={<Link to="/ledgers/$uuid/entries/new" params={{ uuid: periodUuid }} />}
            >
              <PlusIcon data-icon="inline-start" />
              Ghi bút toán
            </Button>
          )}
        </div>
      }
    >
      <div className="mt-6">
        {entries.length === 0 ? <EntriesEmptyState periodUuid={periodUuid} /> : <Card>Hello</Card>}
      </div>
    </ContentLayout>
  );
}
