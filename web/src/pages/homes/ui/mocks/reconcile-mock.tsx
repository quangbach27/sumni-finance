import { formatNumber } from '@/shared/lib/format-money';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/shadcn/alert';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import { Progress } from '@/shared/ui/shadcn/progress';

import { getClosingBalance, SAMPLE_FUND_SOURCES, SAMPLE_TOTALS } from '../../model/sample-period';
import { MockWindow } from '../mock-window';

const cash = SAMPLE_FUND_SOURCES.find((fundSource) => fundSource.type === 'cash')!;
const cashBalance = getClosingBalance(cash);
// The statement says a little less than the books: the mismatch the app reports.
const actualBalance = cashBalance - 1_000;
const rows = [SAMPLE_FUND_SOURCES.find((fundSource) => fundSource.isReconciled)!, cash];

/** Mirrors the reconcile step and the reconcile dialog of a closed period. */
export function ReconcileMock() {
  return (
    <MockWindow title="Chi tiết kỳ · Đối soát">
      <div className="flex items-end justify-between gap-2">
        <p className="text-base font-bold">Tiến độ đối soát</p>
        <p className="text-muted-foreground">
          <strong className="text-foreground tabular-nums">
            {SAMPLE_TOTALS.reconciledCount}/{SAMPLE_TOTALS.fundSourceCount}
          </strong>{' '}
          nguồn quỹ đã khớp
        </p>
      </div>
      <Progress
        className="mt-3 **:data-[slot=progress-track]:h-2"
        value={SAMPLE_TOTALS.reconciledCount}
        max={SAMPLE_TOTALS.fundSourceCount}
      />

      <ul className="mt-3 divide-y rounded-xl border">
        {rows.map((fundSource) => (
          <li key={fundSource.name} className="flex items-center gap-3 px-4 py-2.5">
            <span className="flex-1 font-semibold">{fundSource.name}</span>
            <span className="font-semibold tabular-nums">
              {formatNumber(getClosingBalance(fundSource))}
            </span>
            {fundSource.isReconciled ? (
              <Badge className="bg-primary/10 text-primary h-6 px-2.5 font-semibold">Đã khớp</Badge>
            ) : (
              <>
                <Badge className="bg-muted text-muted-foreground h-6 px-2.5 font-semibold">
                  Chưa đối soát
                </Badge>
                <span className="text-primary font-semibold">Đối soát</span>
              </>
            )}
          </li>
        ))}
      </ul>

      <div className="bg-card mt-3 space-y-3 rounded-xl border p-4 shadow-lg shadow-black/5">
        <p className="text-base font-bold">Đối soát {cash.name}</p>
        <div className="bg-muted flex items-center justify-between gap-4 rounded-xl px-4 py-3">
          <span className="text-muted-foreground">Số dư hệ thống</span>
          <span className="text-base font-bold tabular-nums">{formatNumber(cashBalance)}</span>
        </div>
        <div className="space-y-1.5">
          <p className="font-medium">Số dư thực tế (theo sao kê)</p>
          <div className="border-destructive ring-destructive/20 flex h-11 items-center justify-end rounded-lg border px-3 text-base font-bold tabular-nums ring-3">
            {formatNumber(actualBalance)}
          </div>
        </div>
        <Alert variant="destructive" className="bg-destructive/10 border-transparent px-4 py-3">
          <AlertTitle className="font-bold tabular-nums">
            Lệch −{formatNumber(cashBalance - actualBalance)}
          </AlertTitle>
          <AlertDescription>
            Kiểm tra lại bút toán của nguồn quỹ này, hoặc mở lại kỳ để sửa.
          </AlertDescription>
        </Alert>
        <div className="flex justify-end gap-2">
          <Button variant="outline">Hủy</Button>
          <Button disabled>Xác nhận khớp</Button>
        </div>
      </div>
    </MockWindow>
  );
}
