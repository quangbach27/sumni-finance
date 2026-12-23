import { cn } from 'cn';
import { ArrowRightIcon } from 'lucide-react';

import type { LedgerEntry } from '@/entities/ledgers';

import { formatNumber, formatVnd } from '@/shared/lib/format-money';

/** The entry's signed amount and the fund source balance before → after it. */
export function EntryAmountCard({ entry }: { entry: LedgerEntry }) {
  const isInflow = entry.direction === 'inflow';

  return (
    <div className="bg-muted/50 flex flex-wrap items-end justify-between gap-4 rounded-xl border p-5">
      <div>
        <p className="text-muted-foreground">{isInflow ? 'Nợ · thu vào' : 'Có · chi ra'}</p>
        <p
          className={cn(
            'text-4xl font-bold tabular-nums',
            isInflow ? 'text-primary' : 'text-destructive',
          )}
        >
          {isInflow ? '+' : '−'}
          {formatVnd(entry.amount)}
        </p>
      </div>
      <div className="text-right">
        <p className="text-muted-foreground">Số dư nguồn quỹ</p>
        <p className="flex items-center justify-end gap-2 tabular-nums">
          <span className="text-muted-foreground">{formatNumber(entry.balanceBefore)}</span>
          <ArrowRightIcon className="text-muted-foreground size-4" aria-hidden />
          <span className="text-lg font-bold">{formatNumber(entry.balanceAfter)}</span>
        </p>
      </div>
    </div>
  );
}
