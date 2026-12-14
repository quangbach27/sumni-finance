import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { PlusIcon } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { formatDayMonth } from '@/shared/lib/format-date';
import { ContentLayout } from '@/shared/ui/layout/content-layout';
import { LedgerPeriodOverview } from '@/shared/ui/ledger-period-overview';
import { Button } from '@/shared/ui/shadcn/button';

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
      additionalContent={
        // Entries can only be posted while the period is open.
        period.status === 'opened' && (
          <Button
            size="lg"
            nativeButton={false}
            render={<Link to="/ledgers/$uuid/entries/new" params={{ uuid }} />}
          >
            <PlusIcon data-icon="inline-start" />
            Ghi bút toán
          </Button>
        )
      }
    >
      <div className="mt-6">
        <LedgerPeriodOverview
          compact
          status={period.status}
          openingBalance={period.openingBalance}
          currentBalance={period.openingBalance + period.totalInflow - period.totalOutflow}
          totalInflow={period.totalInflow}
          totalOutflow={period.totalOutflow}
        />
      </div>
    </ContentLayout>
  );
}
