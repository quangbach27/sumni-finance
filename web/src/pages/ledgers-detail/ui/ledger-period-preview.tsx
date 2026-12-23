import { useSuspenseQuery } from '@tanstack/react-query';

import { ledgerQueries } from '@/entities/ledgers';

import { LedgerPeriodOverview } from '@/shared/ui/ledger-period-overview';

type Props = {
  periodUuid: string;
};
export function LedgerPeriodPreview({ periodUuid }: Props) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));

  return (
    <LedgerPeriodOverview
      className="rounded-none ring-0"
      compact
      status={period.status}
      openingBalance={period.openingBalance}
      currentBalance={period.openingBalance + period.totalInflow - period.totalOutflow}
      totalInflow={period.totalInflow}
      totalOutflow={period.totalOutflow}
    />
  );
}
