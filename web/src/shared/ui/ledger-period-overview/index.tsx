import { cn } from 'cn';
import type { ReactNode } from 'react';

import { Card } from '@/shared/ui/shadcn/card';

import { PeriodAlert } from './period-alert';
import { PeriodBalances } from './period-balances';
import { PeriodHeader } from './period-header';

export { PeriodStatusBadge } from './period-status-badge';

type LedgerPeriodStatus = 'opened' | 'closed' | 'reconciled';

type Balances = {
  openingBalance: number;
  currentBalance: number;
  totalInflow: number;
  totalOutflow: number;
};

type CompactProps = Balances & {
  compact: true;
  status?: LedgerPeriodStatus;
  className?: string;
};

type FullProps = Balances & {
  compact?: false;
  className?: string;
  status: LedgerPeriodStatus;
  name: string;
  openDate: Date;
  closeDate: Date;
  reconciledCount: number;
  fundSourceCount: number;
  /** Shown in the header on wide layouts only. */
  actions?: ReactNode;
};

type LedgerPeriodOverviewProps = CompactProps | FullProps;

// The close deadline warning starts this many days ahead.
const DEADLINE_WARNING_DAYS = 3;

const toDayNumber = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

// closeDate is the last day of the period, so it counts towards the total.
function getDayProgress(openDate: Date, closeDate: Date) {
  const total = toDayNumber(closeDate) - toDayNumber(openDate) + 1;
  const current = toDayNumber(new Date()) - toDayNumber(openDate) + 1;

  return { current: Math.min(Math.max(current, 1), total), total };
}

export function LedgerPeriodOverview(props: LedgerPeriodOverviewProps) {
  const { openingBalance, currentBalance, totalInflow, totalOutflow } = props;
  const status = props.status ?? 'opened';
  const balances = { openingBalance, currentBalance, totalInflow, totalOutflow };
  const dayProgress =
    !props.compact && status === 'opened'
      ? getDayProgress(props.openDate, props.closeDate)
      : undefined;

  return (
    <Card className={cn('@container gap-0 py-0', props.className)}>
      {!props.compact && (
        <PeriodHeader
          name={props.name}
          status={status}
          openDate={props.openDate}
          closeDate={props.closeDate}
          reconciledCount={props.reconciledCount}
          fundSourceCount={props.fundSourceCount}
          dayProgress={dayProgress}
          actions={props.actions}
        />
      )}

      {!props.compact && status === 'closed' && <PeriodAlert status="closed" />}

      {!props.compact &&
        status === 'opened' &&
        toDayNumber(props.closeDate) - toDayNumber(new Date()) <= DEADLINE_WARNING_DAYS && (
          <PeriodAlert
            status="opened"
            closeDate={props.closeDate}
            daysLeft={toDayNumber(props.closeDate) - toDayNumber(new Date())}
          />
        )}

      <PeriodBalances
        {...balances}
        isOpen={status === 'opened'}
        dayProgress={dayProgress && `Ngày ${dayProgress.current}/${dayProgress.total}`}
      />
    </Card>
  );
}
