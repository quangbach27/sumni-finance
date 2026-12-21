import { useSuspenseQuery } from '@tanstack/react-query';
import { CheckIcon } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { formatNumber } from '@/shared/lib/format-money';
import { Alert, AlertDescription } from '@/shared/ui/shadcn/alert';
import { Button } from '@/shared/ui/shadcn/button';
import { Progress } from '@/shared/ui/shadcn/progress';
import { toast } from '@/shared/ui/shadcn/toast';

import { getTotalSystemBalance } from '../model/statement-balance';

import { CompleteReconciliationLazyDialog } from './complete-reconciliation-lazy-dialog';
import { StatementRow, StatementRowHeader } from './statement-row';

/** The reconciliation of a closed period. Read-only once the period is reconciled. */
export function ReconcilePanel({ periodUuid }: { periodUuid: string }) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));

  const { statements } = period;
  const reconciledCount = statements.filter((statement) => statement.reconciledAt).length;
  const remainingCount = statements.length - reconciledCount;

  return (
    <div className="@container px-5 py-5 md:px-6">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Tiến độ đối soát</h2>
          <p className="text-muted-foreground">
            <strong className="text-foreground tabular-nums">
              {reconciledCount}/{statements.length}
            </strong>{' '}
            nguồn quỹ đã khớp
          </p>
        </div>
        <div className="text-right">
          <p className="text-muted-foreground text-xs whitespace-nowrap @sm:text-sm">
            Số dư cuối kỳ (hệ thống)
          </p>
          <p className="text-2xl font-bold tabular-nums @2xl:text-3xl">
            {formatNumber(getTotalSystemBalance(statements))}
          </p>
        </div>
      </div>

      <Progress
        className="mt-4 **:data-[slot=progress-track]:h-2"
        value={reconciledCount}
        max={Math.max(statements.length, 1)}
        aria-label="Tiến độ đối soát"
        getAriaValueText={() => `${reconciledCount}/${statements.length} nguồn quỹ đã khớp`}
      />

      <div className="mt-4 border-t @2xl:mt-0 @2xl:border-t-0">
        <StatementRowHeader />
        <ul className="divide-y">
          {statements.map((statement) => (
            <StatementRow key={statement.uuid} periodUuid={periodUuid} statement={statement} />
          ))}
        </ul>
      </div>

      {period.status === 'closed' && (
        <div className="mt-2 flex flex-col items-stretch gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-end">
          {remainingCount > 0 && (
            <Alert
              role="note"
              className="border-warning-border bg-warning-subtle text-warning-foreground px-4 py-2.5 @2xl:flex-1"
            >
              <AlertDescription className="text-current">
                Còn {remainingCount} nguồn quỹ chưa khớp. Cả {statements.length} nguồn quỹ cần khớp
                để hoàn tất đối soát.
              </AlertDescription>
            </Alert>
          )}
          <CompleteReconciliationLazyDialog
            dialogProps={{ periodUuid }}
            onLoadError={() =>
              toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })
            }
            renderTrigger={(props) => (
              <Button
                {...props}
                size="lg"
                className="h-11 px-5 has-data-[icon=inline-start]:pl-4"
                disabled={statements.length === 0 || remainingCount > 0}
              >
                <CheckIcon data-icon="inline-start" />
                Hoàn tất đối soát
              </Button>
            )}
          />
        </div>
      )}
    </div>
  );
}
