import type { ReactNode } from 'react';

import { getFundSourceOwnerLine } from '@/entities/fund-sources';

import { formatDayMonthTime } from '@/shared/lib/format-date';
import { formatNumber } from '@/shared/lib/format-money';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Button } from '@/shared/ui/shadcn/button';

import { getSystemBalance } from '../model/statement-balance';
import { useStatement } from '../model/use-statement';

import {
  StatementDialog,
  StatementDialogBody,
  StatementDialogFooter,
} from './statement-dialog-layout';
import { StatementStatusBadge } from './statement-status-badge';

type StatementDetailDialogProps = DialogControlProps & {
  periodUuid: string;
  statementUuid: string;
};

export function StatementDetailDialog({
  periodUuid,
  statementUuid,
  open,
  onOpenChange,
}: StatementDetailDialogProps) {
  const statement = useStatement(periodUuid, statementUuid);

  if (!statement?.reconciledAt) return null;

  const { fundSource, reconciledAt } = statement;
  const systemBalance = getSystemBalance(statement);
  // A statement is only reconciled when both balances are equal.
  const actualBalance = statement.actualBalance ?? systemBalance;

  return (
    <StatementDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Chi tiết đối soát"
      description={`${fundSource.name} · ${getFundSourceOwnerLine(fundSource)}`}
    >
      <StatementDialogBody>
        <dl className="divide-y rounded-xl border">
          <DetailRow label="Số dư hệ thống">{formatNumber(systemBalance)}</DetailRow>
          <DetailRow label="Số dư thực tế (sao kê)">{formatNumber(actualBalance)}</DetailRow>
          <DetailRow label="Chênh lệch">
            {formatNumber(actualBalance - systemBalance)}
            <StatementStatusBadge isReconciled />
          </DetailRow>
        </dl>
        <p className="text-muted-foreground">Đối soát lúc {formatDayMonthTime(reconciledAt)}</p>
      </StatementDialogBody>

      <StatementDialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Đóng
        </Button>
      </StatementDialogFooter>
    </StatementDialog>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-2.5 text-base font-bold tabular-nums">{children}</dd>
    </div>
  );
}
