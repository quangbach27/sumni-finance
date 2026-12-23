import { cn } from 'cn';
import { CheckIcon } from 'lucide-react';

import { formatNumber } from '@/shared/lib/format-money';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Card } from '@/shared/ui/shadcn/card';
import { Progress } from '@/shared/ui/shadcn/progress';

import {
  getClosingBalance,
  getSampleMonth,
  SAMPLE_FUND_SOURCES,
  SAMPLE_TOTALS,
} from '../model/sample-period';

// Illustrative data only: the card shows what a period looks like mid-reconciliation.
const PREVIEW_FUND_SOURCES = SAMPLE_FUND_SOURCES.slice(0, 3);
const { name: periodName } = getSampleMonth();

function MiniSteps() {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <span className="bg-primary/10 text-primary flex size-7 items-center justify-center rounded-full border">
        <CheckIcon className="size-3.5" />
      </span>
      <span className="bg-primary h-0.5 w-6 rounded-full" />
      <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-full text-xs font-semibold">
        2
      </span>
      <span className="bg-border h-0.5 w-6 rounded-full" />
      <span className="bg-muted text-muted-foreground flex size-7 items-center justify-center rounded-full border text-xs font-semibold">
        3
      </span>
    </div>
  );
}

export function PeriodPreviewCard() {
  return (
    <Card className="gap-0 p-6 shadow-xl shadow-black/5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-lg font-bold">{periodName}</span>
        <Badge className="bg-warning-border/60 text-warning-foreground h-6 px-2.5 font-semibold">
          Chờ đối soát
        </Badge>
      </div>
      <div className="mt-3">
        <MiniSteps />
      </div>

      <span className="text-muted-foreground mt-4 text-sm">Số dư cuối kỳ</span>
      <span className="mt-1 text-4xl font-bold tabular-nums md:text-5xl">
        {formatNumber(SAMPLE_TOTALS.closingBalance)}
      </span>

      <Progress
        className="mt-6"
        value={(SAMPLE_TOTALS.reconciledCount / SAMPLE_TOTALS.fundSourceCount) * 100}
        aria-label="Nguồn quỹ đã khớp"
      />
      <span className="text-muted-foreground mt-4 text-sm">
        {SAMPLE_TOTALS.reconciledCount}/{SAMPLE_TOTALS.fundSourceCount} nguồn quỹ đã khớp
      </span>

      <ul className="mt-3 divide-y border-t">
        {PREVIEW_FUND_SOURCES.map((fundSource) => (
          <li key={fundSource.name} className="flex items-center gap-3 py-3.5">
            <span className="flex-1 font-medium">{fundSource.name}</span>
            <span className="font-semibold tabular-nums">
              {formatNumber(getClosingBalance(fundSource))}
            </span>
            <Badge
              className={cn(
                'font-semibold',
                fundSource.isReconciled
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              {fundSource.isReconciled ? 'Đã khớp' : 'Chưa đối soát'}
            </Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}
