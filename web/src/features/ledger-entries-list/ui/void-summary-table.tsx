import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import type { LedgerEntry } from '@/entities/ledgers';

import { formatDate } from '@/shared/lib/format-date';
import { Badge } from '@/shared/ui/shadcn/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/ui/shadcn/collapsible';

import { formatSignedAmount } from '../lib/format-signed-amount';

/** A row spanning the table's columns: date | label | amount. */
const ROW_CLASS_NAME = 'col-span-full grid grid-cols-subgrid items-center px-5 py-3';

type VoidSummaryTableProps = {
  /** The voided (or about to be voided) original entry. */
  entry: LedgerEntry;
  /** Date column of the reversal row, e.g. "Nay" or the void day. */
  reversalDate: ReactNode;
  /** Next to "Bút toán đảo", e.g. a "Tự tạo" badge. */
  reversalAction?: ReactNode;
  /** When set, the reversal row expands to show it. Mounted only while expanded. */
  reversalDetails?: ReactNode;
  /** The last row(s), e.g. a `VoidSummaryFooterRow`. */
  children?: ReactNode;
};

/** The original entry and its reversal, one row each, plus a footer row. */
export function VoidSummaryTable({
  entry,
  reversalDate,
  reversalAction,
  reversalDetails,
  children,
}: VoidSummaryTableProps) {
  const isInflow = entry.direction === 'inflow';
  const reversalDirection = isInflow ? 'outflow' : 'inflow';

  const reversalCells = (
    <SummaryCells
      date={reversalDate}
      label="Bút toán đảo"
      badge={reversalAction}
      amount={
        <span className={cn('font-semibold', isInflow ? 'text-destructive' : 'text-primary')}>
          {formatSignedAmount(entry.amount, reversalDirection)}
        </span>
      }
      suffix={
        reversalDetails && (
          <ChevronDownIcon
            className="text-muted-foreground size-4 transition-transform group-data-panel-open:rotate-180"
            aria-hidden
          />
        )
      }
    />
  );

  return (
    <div className="grid grid-cols-[auto_1fr_auto] gap-x-4 divide-y overflow-hidden rounded-xl border">
      <div className={ROW_CLASS_NAME}>
        <SummaryCells
          date={formatDate(entry.occurredAt)}
          label="Bút toán gốc"
          badge={
            <Badge variant="outline" className="border-destructive text-destructive">
              Đã hủy
            </Badge>
          }
          amount={
            <span className="text-muted-foreground line-through">
              {formatSignedAmount(entry.amount, entry.direction)}
            </span>
          }
        />
      </div>
      {reversalDetails ? (
        <Collapsible className="col-span-full grid grid-cols-subgrid">
          <CollapsibleTrigger
            className={cn(
              ROW_CLASS_NAME,
              'group focus-visible:ring-ring/50 bg-primary/10 text-left outline-none focus-visible:ring-3 focus-visible:ring-inset',
            )}
          >
            {reversalCells}
          </CollapsibleTrigger>
          <CollapsibleContent className="bg-primary/5 col-span-full grid grid-cols-subgrid border-t px-5">
            <div className="col-span-2 col-start-2">{reversalDetails}</div>
          </CollapsibleContent>
        </Collapsible>
      ) : (
        <div className={ROW_CLASS_NAME}>{reversalCells}</div>
      )}
      {children}
    </div>
  );
}

type SummaryCellsProps = {
  date: ReactNode;
  label: string;
  badge?: ReactNode;
  amount: ReactNode;
  /** After the amount, e.g. an expand chevron. */
  suffix?: ReactNode;
};

function SummaryCells({ date, label, badge, amount, suffix }: SummaryCellsProps) {
  return (
    <>
      <span className="text-muted-foreground tabular-nums">{date}</span>
      <span className="flex min-w-0 items-center gap-3">
        <span className="font-medium">{label}</span>
        {badge}
      </span>
      <span className="flex items-center justify-end gap-3 tabular-nums">
        {amount}
        {suffix}
      </span>
    </>
  );
}

type VoidSummaryFooterRowProps = {
  label: ReactNode;
  value: ReactNode;
  className?: string;
};

/** A summary row under the two entries, e.g. the balance change. */
export function VoidSummaryFooterRow({ label, value, className }: VoidSummaryFooterRowProps) {
  return (
    <div
      className={cn(
        'col-span-full flex flex-wrap items-center justify-between gap-3 px-5 py-3',
        className,
      )}
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
