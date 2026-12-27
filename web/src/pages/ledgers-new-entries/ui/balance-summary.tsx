import { cn } from 'cn';

import { formatNumber } from '@/shared/lib/format-money';

export type BalanceSummaryProps = {
  currentBalance: number;
  totalInflow: number;
  totalOutflow: number;
  className?: string;
};

type FigureProps = {
  label: string;
  value: string;
  className?: string;
  valueClassName?: string;
};

function Figure({ label, value, className, valueClassName }: FigureProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className={cn('text-lg font-bold tabular-nums @4xl:text-xl', valueClassName)}>
        {value}
      </span>
    </div>
  );
}

const Operator = ({ children }: { children: string }) => (
  <span className="text-muted-foreground self-center text-lg" aria-hidden>
    {children}
  </span>
);

/**
 * Số dư hiện tại + Thu vào − Chi ra = Số dư sau khi lưu, for wide layouts.
 * Columns share the available width instead of fitting their text, so nothing moves while
 * amounts are typed (they only grow for numbers too long for their column).
 */
export function BalanceSummary({
  currentBalance,
  totalInflow,
  totalOutflow,
  className,
}: BalanceSummaryProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3 @4xl:grid-cols-[1fr_auto_1fr_auto_1fr_1.7fr]',
        className,
      )}
    >
      <Figure label="Số dư hiện tại" value={formatNumber(currentBalance)} />
      <Operator>+</Operator>
      <Figure label="Thu vào" value={formatNumber(totalInflow)} valueClassName="text-primary" />
      <Operator>−</Operator>
      <Figure label="Chi ra" value={formatNumber(totalOutflow)} valueClassName="text-destructive" />
      <div className="col-span-full flex items-center justify-end gap-3 @4xl:col-span-1">
        <Operator>=</Operator>
        <Figure
          label="Số dư sau khi lưu"
          value={formatNumber(currentBalance + totalInflow - totalOutflow)}
          className="bg-muted min-w-52 rounded-lg px-4 py-2 @4xl:min-w-0 @4xl:flex-1"
          valueClassName="text-2xl @4xl:text-2xl"
        />
      </div>
    </div>
  );
}

/** The same figures, stacked for the mobile footer. */
export function CompactBalanceSummary({
  currentBalance,
  totalInflow,
  totalOutflow,
}: BalanceSummaryProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="flex flex-col text-sm">
        <span className="text-muted-foreground">Hiện tại {formatNumber(currentBalance)}</span>
        <span className="tabular-nums">
          <span className="text-primary">+{formatNumber(totalInflow)}</span>
          <span className="text-muted-foreground"> · </span>
          <span className="text-destructive">−{formatNumber(totalOutflow)}</span>
        </span>
      </div>
      <div className="ml-auto flex flex-col items-end">
        <span className="text-muted-foreground text-sm">Sau khi lưu</span>
        <span className="text-2xl font-bold tabular-nums">
          {formatNumber(currentBalance + totalInflow - totalOutflow)}
        </span>
      </div>
    </div>
  );
}
