import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { cn } from 'cn';
import { CheckIcon, ChevronRightIcon, FileTextIcon } from 'lucide-react';

import { type LedgerPeriod, ledgerQueries } from '@/entities/ledgers';

import { formatDate, formatDayMonth } from '@/shared/lib/format-date';
import { formatNumber } from '@/shared/lib/format-money';
import { Button } from '@/shared/ui/shadcn/button';
import { Card } from '@/shared/ui/shadcn/card';
import { Separator } from '@/shared/ui/shadcn/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

const PREVIOUS_PERIOD_COUNT = 5;

function BalanceChange({ period }: { period: LedgerPeriod }) {
  if (period.closingBalance === undefined) return '–';

  const change = period.closingBalance - period.openingBalance;

  return (
    <span className={cn(change > 0 && 'text-primary', change < 0 && 'text-destructive')}>
      {change > 0 && '+'}
      {change < 0 && '−'}
      {formatNumber(Math.abs(change))}
    </span>
  );
}

const formatClosingBalance = ({ closingBalance }: LedgerPeriod) =>
  closingBalance === undefined ? '–' : formatNumber(closingBalance);

const formatReconciledAt = ({ reconciledAt }: LedgerPeriod) =>
  reconciledAt ? formatDate(reconciledAt) : '–';

// TODO: link to the period's report once that page exists.
function PeriodTable({ periods }: { periods: LedgerPeriod[] }) {
  return (
    <Card className="hidden py-0 @3xl:block">
      <Table className="tabular-nums">
        <TableHeader className="bg-muted/60">
          <TableRow className="*:text-muted-foreground text-xs *:px-6">
            <TableHead>Kỳ</TableHead>
            <TableHead className="text-right">Đầu kỳ</TableHead>
            <TableHead className="text-right">Biến động</TableHead>
            <TableHead className="text-right">Cuối kỳ</TableHead>
            <TableHead>Đối soát</TableHead>
            <TableHead className="text-right">Chứng từ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {periods.map((period) => (
            <TableRow key={period.uuid} className="*:px-6 *:py-3">
              <TableCell>
                <p className="font-semibold">{period.name}</p>
                <p className="text-muted-foreground">
                  {formatDayMonth(period.openDate)} – {formatDayMonth(period.closeDate)}
                </p>
              </TableCell>
              <TableCell className="text-right">{formatNumber(period.openingBalance)}</TableCell>
              <TableCell className="text-right">
                <BalanceChange period={period} />
              </TableCell>
              <TableCell className="text-right font-bold">{formatClosingBalance(period)}</TableCell>
              <TableCell>
                <span className="flex items-center gap-1.5">
                  <CheckIcon className="size-4" aria-hidden="true" />
                  {formatReconciledAt(period)}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="text-primary"
                    nativeButton={false}
                    render={<Link to="/ledgers/$uuid/entries" params={{ uuid: period.uuid }} />}
                  >
                    Xem bút toán
                  </Button>
                  {/* <Button variant="outline" size="lg" dis> */}
                  {/*   <FileTextIcon data-icon="inline-start" /> */}
                  {/*   Báo cáo */}
                  {/* </Button> */}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function PeriodCardList({ periods }: { periods: LedgerPeriod[] }) {
  return (
    <ul className="space-y-3 @3xl:hidden">
      {periods.map((period) => (
        <li key={period.uuid}>
          <Card className="gap-3 px-4 py-3 tabular-nums">
            <div className="flex justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{period.name}</p>
                <p className="text-muted-foreground flex items-center gap-1">
                  <CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  Đối soát {formatReconciledAt(period)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-base font-bold">{formatClosingBalance(period)}</p>
                <p>
                  <BalanceChange period={period} />
                </p>
              </div>
            </div>
            <Separator />
            <div className="flex justify-between">
              <Button
                variant="link"
                className="px-0"
                nativeButton={false}
                render={<Link to="/ledgers/$uuid/entries" params={{ uuid: period.uuid }} />}
              >
                Xem bút toán
                <ChevronRightIcon data-icon="inline-end" />
              </Button>
              <Button variant="link" className="px-0">
                <FileTextIcon data-icon="inline-start" />
                Báo cáo
              </Button>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function PreviousPeriods() {
  const { data } = useSuspenseQuery(
    ledgerQueries.list({ status: 'reconciled', page_size: PREVIOUS_PERIOD_COUNT }),
  );

  if (data.items.length === 0) return null;

  return (
    <section className="@container mt-8 space-y-3">
      <h2 className="text-lg font-bold">Các kỳ trước</h2>
      <PeriodTable periods={data.items} />
      <PeriodCardList periods={data.items} />
    </section>
  );
}
