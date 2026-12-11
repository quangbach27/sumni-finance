import { cn } from 'cn';

import { formatNumber } from '@/shared/lib/format-money';
import { Separator } from '@/shared/ui/shadcn/separator';

// Zero has no sign. "−" is the minus sign, which is as wide as "+".
const formatFlow = (value: number, sign: '+' | '−') =>
  value === 0 ? '0' : `${sign}${formatNumber(value)}`;

function BalanceChange({ change }: { change: number }) {
  if (change === 0) {
    return <p className="text-muted-foreground font-medium">Không đổi so với đầu kỳ</p>;
  }

  return (
    <p className={cn('font-semibold', change > 0 ? 'text-primary' : 'text-destructive')}>
      <span aria-hidden="true">{change > 0 ? '▲' : '▼'}</span>
      <span className="sr-only">{change > 0 ? 'Tăng' : 'Giảm'}</span>{' '}
      {formatNumber(Math.abs(change))} so với đầu kỳ
    </p>
  );
}

function Bar({ ratio, className }: { ratio: number; className: string }) {
  return (
    <div className="bg-muted h-2 overflow-hidden rounded-full" aria-hidden="true">
      <div
        className={cn('h-full rounded-full', className)}
        style={{ width: `${Math.min(ratio, 1) * 100}%` }}
      />
    </div>
  );
}

type PeriodBalancesProps = {
  openingBalance: number;
  currentBalance: number;
  totalInflow: number;
  totalOutflow: number;
  isOpen: boolean;
  dayProgress?: string;
};

export function PeriodBalances({
  openingBalance,
  currentBalance,
  totalInflow,
  totalOutflow,
  isOpen,
  dayProgress,
}: PeriodBalancesProps) {
  // With no inflow, any spending fills the bar.
  const spentRatio = totalInflow > 0 ? totalOutflow / totalInflow : Number(totalOutflow > 0);
  const spentCaption =
    totalInflow > 0
      ? `Đã chi ${Math.round(spentRatio * 100)}% số thu trong kỳ`
      : 'Chưa có khoản thu trong kỳ';
  const largestFlow = Math.max(totalInflow, totalOutflow, 1);

  const flows = [
    {
      label: 'Thu vào (Nợ)',
      amount: formatFlow(totalInflow, '+'),
      ratio: totalInflow / largestFlow,
      textClassName: 'text-primary',
      barClassName: 'bg-primary',
    },
    {
      label: 'Chi ra (Có)',
      amount: formatFlow(totalOutflow, '−'),
      ratio: totalOutflow / largestFlow,
      textClassName: 'text-destructive',
      barClassName: 'bg-destructive',
    },
  ];

  return (
    <div className="grid tabular-nums @2xl:grid-cols-2">
      <div className="px-5 py-3 @2xl:p-6">
        <p className="text-muted-foreground">
          {isOpen ? 'Số dư hiện tại' : 'Số dư cuối kỳ (hệ thống)'}
        </p>
        <p className="text-4xl font-bold tracking-tight @2xl:my-2 @2xl:text-5xl">
          {formatNumber(currentBalance)}
        </p>
        <BalanceChange change={currentBalance - openingBalance} />
        <p className="text-muted-foreground mt-6 hidden @2xl:block">
          Số dư đầu kỳ{' '}
          <span className="text-foreground font-semibold">{formatNumber(openingBalance)}</span>
        </p>
      </div>

      {/* Narrow layout */}
      <div className="px-5 pb-4 @2xl:hidden">
        <dl className="grid grid-cols-2 gap-2">
          {flows.map((flow) => (
            <div key={flow.label} className="bg-muted/60 rounded-lg px-3 py-2.5">
              <dt className="text-muted-foreground">{flow.label}</dt>
              <dd className={cn('text-base font-bold', flow.textClassName)}>{flow.amount}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 space-y-1.5">
          <Bar ratio={spentRatio} className="bg-destructive" />
          <p className="text-muted-foreground">{spentCaption}</p>
        </div>
        <Separator className="my-3" />
        <div className="text-muted-foreground flex justify-between gap-2">
          <p>
            Đầu kỳ{' '}
            <span className="text-foreground font-semibold">{formatNumber(openingBalance)}</span>
          </p>
          {dayProgress && <p>{dayProgress}</p>}
        </div>
      </div>

      {/* Wide layout */}
      <div className="hidden flex-col justify-center gap-5 border-l p-6 @2xl:flex">
        <dl className="space-y-5">
          {flows.map((flow) => (
            <div key={flow.label} className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">{flow.label}</dt>
              <dd className={cn('text-xl font-bold', flow.textClassName)}>{flow.amount}</dd>
              <dd className="w-full">
                <Bar ratio={flow.ratio} className={flow.barClassName} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-muted-foreground">{spentCaption}</p>
      </div>
    </div>
  );
}
