import { cn } from 'cn';

import { formatNumber } from '@/shared/lib/format-money';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/shadcn/table';

import { getClosingBalance, SAMPLE_FUND_SOURCES, SAMPLE_TOTALS } from '../../model/sample-period';
import { MockWindow } from '../mock-window';

function Change({ value }: { value: number }) {
  if (value === 0) return <span className="text-muted-foreground">Không đổi</span>;

  return (
    <span className={cn(value > 0 ? 'text-primary' : 'text-destructive')}>
      {value > 0 ? '▲' : '▼'} {formatNumber(Math.abs(value))}
    </span>
  );
}

/** Each fund source's balances within the period. */
export function FundSourcesMock() {
  return (
    <MockWindow title="Chi tiết kỳ · Nguồn quỹ">
      <div className="overflow-hidden rounded-xl border">
        <Table className="tabular-nums">
          <TableHeader className="bg-muted/60">
            <TableRow className="*:text-muted-foreground text-xs">
              <TableHead className="pl-3">Nguồn quỹ</TableHead>
              <TableHead className="text-right">Đầu kỳ</TableHead>
              <TableHead className="text-right">Biến động</TableHead>
              <TableHead className="pr-3 text-right">Cuối kỳ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SAMPLE_FUND_SOURCES.map((fundSource) => {
              const closingBalance = getClosingBalance(fundSource);

              return (
                <TableRow key={fundSource.name}>
                  <TableCell className="pl-3">
                    <span className="flex items-center gap-2">
                      <span className="bg-muted text-primary flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                        {fundSource.name.charAt(0)}
                      </span>
                      <span>
                        <span className="block font-semibold">{fundSource.name}</span>
                        <span className="text-muted-foreground block text-xs">
                          {fundSource.type === 'bank' ? 'Ngân hàng' : 'Tiền mặt'}
                        </span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(fundSource.openingBalance)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Change value={closingBalance - fundSource.openingBalance} />
                  </TableCell>
                  <TableCell className="pr-3 text-right font-bold">
                    {formatNumber(closingBalance)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter className="font-bold">
            <TableRow>
              <TableCell className="pl-3">Tổng</TableCell>
              <TableCell className="text-right">
                {formatNumber(SAMPLE_TOTALS.openingBalance)}
              </TableCell>
              <TableCell className="text-right">
                <Change value={SAMPLE_TOTALS.closingBalance - SAMPLE_TOTALS.openingBalance} />
              </TableCell>
              <TableCell className="pr-3 text-right">
                {formatNumber(SAMPLE_TOTALS.closingBalance)}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </MockWindow>
  );
}
