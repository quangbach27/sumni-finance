import { Link } from '@tanstack/react-router';
import { ArrowRightIcon } from 'lucide-react';

import type { LedgerPeriodDetail } from '@/entities/ledgers';

import { LedgerPeriodOverview } from '@/shared/ui/ledger-period-overview';
import { Button } from '@/shared/ui/shadcn/button';

export function UnlockedPeriodCard({ period }: { period: LedgerPeriodDetail }) {
  return (
    <LedgerPeriodOverview
      name={period.name}
      status={period.status}
      openDate={period.openDate}
      closeDate={period.closeDate}
      openingBalance={period.openingBalance}
      // The API has no closing balance until the period is reconciled.
      currentBalance={period.openingBalance + period.totalInflow - period.totalOutflow}
      totalInflow={period.totalInflow}
      totalOutflow={period.totalOutflow}
      reconciledCount={period.statements.filter((statement) => statement.reconciledAt).length}
      fundSourceCount={period.statements.length}
      actions={
        period.status === 'opened' && (
          <Button
            size="lg"
            nativeButton={false}
            render={<Link to="/ledgers/$uuid" params={{ uuid: period.uuid }} />}
          >
            Vào sổ
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        )
      }
    />
  );
}
