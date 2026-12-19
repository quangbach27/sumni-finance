import { ArrowRightIcon, CheckIcon } from 'lucide-react';

import { formatDate } from '@/shared/lib/format-date';
import { formatNumber } from '@/shared/lib/format-money';
import { LedgerPeriodOverview } from '@/shared/ui/ledger-period-overview';
import { Button } from '@/shared/ui/shadcn/button';
import { Card } from '@/shared/ui/shadcn/card';

import { getSampleMonth, SAMPLE_TOTALS } from '../../model/sample-period';
import { MockWindow } from '../mock-window';

import { SignedAmount } from './signed-amount';

const current = getSampleMonth();
const previous = getSampleMonth(-1);
const beforePrevious = getSampleMonth(-2);

// Reconciled two days after the period closed.
const reconciledAfter = (closeDate: Date) => new Date(closeDate.getTime() + 2 * 86_400_000);

// The previous period closed at this period's opening balance.
const PREVIOUS_PERIODS = [
  {
    ...previous,
    openingBalance: 980_450,
    closingBalance: SAMPLE_TOTALS.openingBalance,
  },
  { ...beforePrevious, openingBalance: 1_120_000, closingBalance: 980_450 },
];

/** Mirrors the Sổ cái page: the open period, then the reconciled ones. */
export function PeriodsMock() {
  return (
    <MockWindow title="Sổ cái · Danh sách kỳ">
      <LedgerPeriodOverview
        className="shadow-none"
        name={current.name}
        status="opened"
        openDate={current.openDate}
        closeDate={current.closeDate}
        openingBalance={SAMPLE_TOTALS.openingBalance}
        currentBalance={SAMPLE_TOTALS.closingBalance}
        totalInflow={SAMPLE_TOTALS.totalInflow}
        totalOutflow={SAMPLE_TOTALS.totalOutflow}
        reconciledCount={0}
        fundSourceCount={SAMPLE_TOTALS.fundSourceCount}
        actions={
          <Button size="lg">
            Vào sổ
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        }
      />

      <p className="mt-4 mb-2 font-bold">Các kỳ trước</p>
      <ul className="space-y-2">
        {PREVIOUS_PERIODS.map((period) => (
          <li key={period.name}>
            <Card className="flex-row justify-between gap-3 px-4 py-3 tabular-nums shadow-none">
              <div className="min-w-0">
                <p className="font-semibold">{period.name}</p>
                <p className="text-muted-foreground flex items-center gap-1">
                  <CheckIcon className="size-3.5 shrink-0" />
                  Đối soát {formatDate(reconciledAfter(period.closeDate))}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-base font-bold">{formatNumber(period.closingBalance)}</p>
                <SignedAmount value={period.closingBalance - period.openingBalance} />
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </MockWindow>
  );
}
