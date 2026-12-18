import { FundSourceAvatar, getFundSourceOwnerLine } from '@/entities/fund-sources';
import type { LedgerStatement } from '@/entities/ledgers';

import { formatDayMonthTime } from '@/shared/lib/format-date';
import { formatNumber } from '@/shared/lib/format-money';
import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { getSystemBalance } from '../model/statement-balance';

import { ReconcileStatementLazyDialog } from './reconcile-statement-lazy-dialog';
import { StatementDetailLazyDialog } from './statement-detail-lazy-dialog';
import { StatementStatusBadge } from './statement-status-badge';

const showLoadError = () => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' });

/** Column headings, on wide layouts only. Follows the columns of `StatementRow`. */
export function StatementRowHeader() {
  return (
    <div
      aria-hidden
      className="text-muted-foreground hidden grid-cols-[3rem_1fr_9rem_11rem_5rem] gap-x-4 border-b py-3 @2xl:grid"
    >
      <span className="col-start-2">Nguồn quỹ</span>
      <span className="text-right">Số dư hệ thống</span>
      <span>Trạng thái</span>
    </div>
  );
}

type StatementRowProps = {
  periodUuid: string;
  statement: LedgerStatement;
};

/** One line on wide layouts; on narrow ones the status and action wrap below the name. */
export function StatementRow({ periodUuid, statement }: StatementRowProps) {
  const { fundSource, reconciledAt } = statement;
  const dialogProps = { periodUuid, statementUuid: statement.uuid };

  return (
    <li className="grid grid-cols-[3rem_1fr_auto] items-center gap-x-4 gap-y-3 py-4 @2xl:grid-cols-[3rem_1fr_9rem_11rem_5rem]">
      <FundSourceAvatar fundSource={fundSource} />

      <div className="min-w-0">
        <p className="truncate text-base font-semibold">{fundSource.name}</p>
        <p className="text-muted-foreground truncate">{getFundSourceOwnerLine(fundSource)}</p>
      </div>

      <p className="text-right text-base font-semibold tabular-nums">
        <span className="sr-only">Số dư hệ thống: </span>
        {formatNumber(getSystemBalance(statement))}
      </p>

      <div className="col-start-2 flex flex-col items-start gap-1 @2xl:col-start-auto">
        <StatementStatusBadge isReconciled={!!reconciledAt} />
        {reconciledAt && (
          <span className="text-muted-foreground">{formatDayMonthTime(reconciledAt)}</span>
        )}
      </div>

      <div className="text-right">
        {reconciledAt ? (
          <StatementDetailLazyDialog
            dialogProps={dialogProps}
            onLoadError={showLoadError}
            renderTrigger={(props) => (
              <Button
                {...props}
                variant="link"
                size="lg"
                className="-mr-2 px-2 font-semibold"
                aria-label={`Xem ${fundSource.name}`}
              >
                Xem
              </Button>
            )}
          />
        ) : (
          <ReconcileStatementLazyDialog
            dialogProps={dialogProps}
            onLoadError={showLoadError}
            renderTrigger={(props) => (
              <Button
                {...props}
                variant="link"
                size="lg"
                className="-mr-2 px-2 font-semibold"
                aria-label={`Đối soát ${fundSource.name}`}
              >
                Đối soát
              </Button>
            )}
          />
        )}
      </div>
    </li>
  );
}
