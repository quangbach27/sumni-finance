import { cn } from 'cn';

import { formatNumber } from '@/shared/lib/format-money';
import { Card } from '@/shared/ui/shadcn/card';

type BalanceSummaryProps = {
  currentBalance: number;
  totalInflow: number;
  totalOutflow: number;
  className?: string;
};

function Figure({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className={cn('text-xl font-bold tabular-nums', className)}>{value}</span>
    </div>
  );
}

const Operator = ({ children }: { children: string }) => (
  <span className="text-muted-foreground self-center text-lg" aria-hidden>
    {children}
  </span>
);

/** Hiện tại + Thu vào − Chi ra = Sau khi lưu, for wide layouts. */
export function BalanceSummary({
  currentBalance,
  totalInflow,
  totalOutflow,
  className,
}: BalanceSummaryProps) {
  return (
    <Card className={cn('flex-row items-end gap-5 px-6 py-4', className)}>
      <Figure label="Hiện tại" value={formatNumber(currentBalance)} />
      <Operator>+</Operator>
      <Figure label="Thu vào" value={formatNumber(totalInflow)} className="text-primary" />
      <Operator>−</Operator>
      <Figure label="Chi ra" value={formatNumber(totalOutflow)} className="text-destructive" />
      <Operator>=</Operator>
      <Figure
        label="Sau khi lưu"
        value={formatNumber(currentBalance + totalInflow - totalOutflow)}
        className="text-3xl"
      />
    </Card>
  );
}

/** The same figures, stacked for the mobile footer. */
export function CompactBalanceSummary({
  currentBalance,
  totalInflow,
  totalOutflow,
}: BalanceSummaryProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col text-sm">
        <span className="text-muted-foreground">Hiện tại {formatNumber(currentBalance)}</span>
        <span className="tabular-nums">
          <span className="text-primary">+{formatNumber(totalInflow)}</span>
          <span className="text-muted-foreground"> · </span>
          <span className="text-destructive">−{formatNumber(totalOutflow)}</span>
        </span>
      </div>
      <div className="flex flex-col items-end">
        <span className="text-muted-foreground text-sm">Sau khi lưu</span>
        <span className="text-2xl font-bold tabular-nums">
          {formatNumber(currentBalance + totalInflow - totalOutflow)}
        </span>
      </div>
    </div>
  );
}
