import { useSuspenseQuery } from '@tanstack/react-query';

import { FundSourceAvatar, getFundSourceOwnerLine } from '@/entities/fund-sources';
import { ledgerQueries } from '@/entities/ledgers';

import { formatNumber } from '@/shared/lib/format-money';
import { Card } from '@/shared/ui/shadcn/card';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

function ChangeCell({ change }: { change: number }) {
  if (change === 0) {
    return <span className="text-muted-foreground">Không đổi</span>;
  }

  return (
    <span className={change > 0 ? 'text-primary' : 'text-destructive'}>
      <span aria-hidden="true">{change > 0 ? '▲' : '▼'}</span>
      <span className="sr-only">{change > 0 ? 'Tăng' : 'Giảm'}</span>{' '}
      {formatNumber(Math.abs(change))}
    </span>
  );
}

type Props = {
  periodUuid: string;
};

/** Opening, change and live balance of each fund source. Shown for an opened period only. */
export function PeriodFundSourcesTable({ periodUuid }: Props) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));

  if (period.status !== 'opened') return null;

  const rows = period.statements.map((statement) => ({
    uuid: statement.uuid,
    fundSource: statement.fundSource,
    opening: statement.openingBalance,
    current: statement.fundSource.balance,
    change: statement.fundSource.balance - statement.openingBalance,
  }));
  const decreasedCount = rows.filter((row) => row.change < 0).length;
  const totalOpening = rows.reduce((total, row) => total + row.opening, 0);
  const totalCurrent = rows.reduce((total, row) => total + row.current, 0);

  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold">
        Nguồn quỹ{' '}
        <span className="text-muted-foreground font-normal">
          · {rows.length}
          {decreasedCount > 0 && ` · ${decreasedCount} giảm`}
        </span>
      </h2>

      <Card className="mt-3 py-0">
        <Table className="tabular-nums">
          <TableHeader className="bg-muted/60">
            <TableRow className="*:text-muted-foreground *:px-4 md:*:px-6">
              <TableHead>Nguồn quỹ</TableHead>
              <TableHead className="hidden text-right md:table-cell">Đầu kỳ</TableHead>
              <TableHead className="text-right">Thay đổi</TableHead>
              <TableHead className="text-right">Hiện tại</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ uuid, fundSource, opening, current, change }) => (
              <TableRow key={uuid} className="*:px-4 *:py-3 md:*:px-6">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <FundSourceAvatar fundSource={fundSource} className="size-10" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{fundSource.name}</p>
                      <p className="text-muted-foreground truncate">
                        {getFundSourceOwnerLine(fundSource)}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground hidden text-right md:table-cell">
                  {formatNumber(opening)}
                </TableCell>
                <TableCell className="text-right">
                  <ChangeCell change={change} />
                </TableCell>
                <TableCell className="text-right text-base font-bold">
                  {formatNumber(current)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter className="bg-muted/60">
            <TableRow className="font-semibold *:px-4 *:py-3 md:*:px-6">
              <TableCell>Tổng</TableCell>
              <TableCell className="hidden text-right md:table-cell">
                {formatNumber(totalOpening)}
              </TableCell>
              <TableCell className="text-right">
                <ChangeCell change={totalCurrent - totalOpening} />
              </TableCell>
              <TableCell className="text-right text-base font-bold">
                {formatNumber(totalCurrent)}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Card>
    </section>
  );
}
