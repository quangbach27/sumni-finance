import { useMemo } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { fundSourceQueries } from '@/entities/fund-sources';

import { formatVnd } from '@/shared/lib/format-money';
import { Card, CardContent, CardDescription, CardTitle } from '@/shared/ui/shadcn/card';

import { summarizeFundSources } from '../lib/summarize';

type LegendRowProps = {
  label: string;
  percent: number;
  amount: number;
  dotClassName: string;
};

function LegendRow({ label, percent, amount, dotClassName }: LegendRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <div className="flex items-center gap-2">
        <span className={`size-2 shrink-0 rounded-full ${dotClassName}`} />
        <span>
          {label} · {Math.round(percent * 100)}%
        </span>
      </div>
      <span className="font-semibold tabular-nums">{formatVnd(amount)}</span>
    </div>
  );
}

export function FundSourceSummary() {
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());

  const summary = useMemo(() => summarizeFundSources(fundSources), [fundSources]);

  return (
    <Card className="bg-primary text-primary-foreground ring-0 [--card-spacing:--spacing(6)]">
      <CardContent className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-12">
        <div className="flex flex-col gap-1">
          <CardDescription className="text-primary-foreground/80">Tổng số dư</CardDescription>
          <CardTitle className="text-4xl font-bold tabular-nums">
            {formatVnd(summary.totalBalance)}
          </CardTitle>
          <CardDescription className="text-primary-foreground/80">
            {summary.count} nguồn quỹ
          </CardDescription>
        </div>

        <div className="flex flex-col gap-3 md:w-1/2">
          <div className="bg-primary-foreground/40 h-2 overflow-hidden rounded-full">
            <div
              className="bg-primary-foreground h-full rounded-full"
              style={{ width: `${summary.bank.percent * 100}%` }}
            />
          </div>
          <LegendRow
            label="Ngân hàng"
            percent={summary.bank.percent}
            amount={summary.bank.totalBalance}
            dotClassName="bg-primary-foreground"
          />
          <LegendRow
            label="Tiền mặt"
            percent={summary.cash.percent}
            amount={summary.cash.totalBalance}
            dotClassName="bg-primary-foreground/40"
          />
        </div>
      </CardContent>
    </Card>
  );
}
