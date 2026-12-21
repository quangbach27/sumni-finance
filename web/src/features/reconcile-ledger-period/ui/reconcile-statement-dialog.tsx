import { type SubmitEvent, useId, useState } from 'react';

import { getFundSourceOwnerLine } from '@/entities/fund-sources';

import { formatNumber } from '@/shared/lib/format-money';
import { useDebouncedValue } from '@/shared/lib/hooks/use-debounced-value';
import { getErrorMessage } from '@/shared/model/error-message';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { MoneyInput } from '@/shared/ui/money-input';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/shadcn/alert';
import { Button } from '@/shared/ui/shadcn/button';
import { Field, FieldLabel } from '@/shared/ui/shadcn/field';
import { toast } from '@/shared/ui/shadcn/toast';

import { useReconcileStatement } from '../api/use-reconcile-statement';
import { getSystemBalance } from '../model/statement-balance';
import { useStatement } from '../model/use-statement';

import {
  StatementDialog,
  StatementDialogBody,
  StatementDialogFooter,
} from './statement-dialog-layout';

type ReconcileStatementDialogProps = DialogControlProps & {
  periodUuid: string;
  statementUuid: string;
};

export function ReconcileStatementDialog({
  periodUuid,
  statementUuid,
  open,
  onOpenChange,
}: ReconcileStatementDialogProps) {
  const statement = useStatement(periodUuid, statementUuid);
  const { mutateAsync, isPending } = useReconcileStatement();

  if (!statement) return null;

  const { fundSource } = statement;

  // Not `mutate` callbacks: a match swaps the row's action that holds this dialog, and
  // those are skipped once it is unmounted.
  const handleConfirm = async (actualBalance: number) => {
    try {
      await mutateAsync({ periodUuid, statementUuid, actualBalance });
    } catch (error) {
      toast.add({
        title: 'Không thể đối soát',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã khớp số dư', description: fundSource.name, type: 'success' });
    onOpenChange(false);
  };

  return (
    <StatementDialog
      open={open}
      onOpenChange={(next) => !isPending && onOpenChange(next)}
      title={`Đối soát ${fundSource.name}`}
      description={getFundSourceOwnerLine(fundSource)}
    >
      {/* Inside the popup, so the typed amount is dropped when the dialog closes. */}
      <ReconcileStatementForm
        systemBalance={getSystemBalance(statement)}
        isPending={isPending}
        onConfirm={handleConfirm}
        onCancel={() => onOpenChange(false)}
      />
    </StatementDialog>
  );
}

type ReconcileStatementFormProps = {
  systemBalance: number;
  isPending: boolean;
  onConfirm: (actualBalance: number) => void;
  onCancel: () => void;
};

function ReconcileStatementForm({
  systemBalance,
  isPending,
  onConfirm,
  onCancel,
}: ReconcileStatementFormProps) {
  const inputId = useId();
  const mismatchId = `${inputId}-mismatch`;
  const [actualBalance, setActualBalance] = useState<number>();

  // Waits for a pause in typing, so a half-typed amount is not reported as a difference.
  const settledBalance = useDebouncedValue(actualBalance, 500);

  // The live amount decides what can be confirmed, and clears the warning at once.
  const isMatch = actualBalance === systemBalance;
  const difference = (settledBalance ?? systemBalance) - systemBalance;
  const isMismatch = actualBalance !== undefined && !isMatch && difference !== 0;

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!isMatch || isPending) return;
    onConfirm(actualBalance);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
      <StatementDialogBody>
        <div className="bg-muted flex items-center justify-between gap-4 rounded-xl px-4 py-3.5">
          <span className="text-muted-foreground">Số dư hệ thống</span>
          <span className="text-lg font-bold tabular-nums">{formatNumber(systemBalance)}</span>
        </div>

        <Field className="**:data-[slot=input-group]:h-12">
          <FieldLabel htmlFor={inputId}>Số dư thực tế (theo sao kê)</FieldLabel>
          <MoneyInput
            id={inputId}
            className="text-lg font-bold tabular-nums md:text-lg"
            placeholder="0"
            value={actualBalance}
            onChange={setActualBalance}
            disabled={isPending}
            aria-invalid={isMismatch || undefined}
            aria-describedby={isMismatch ? mismatchId : undefined}
          />
        </Field>

        {isMismatch && (
          <Alert
            id={mismatchId}
            role="status"
            variant="destructive"
            className="bg-destructive/10 border-transparent px-4 py-3"
          >
            <AlertTitle className="font-bold tabular-nums">
              Lệch {difference > 0 ? '+' : '−'}
              {formatNumber(Math.abs(difference))}
            </AlertTitle>
            <AlertDescription>
              Kiểm tra lại bút toán của nguồn quỹ này, hoặc mở lại kỳ để sửa.
            </AlertDescription>
          </Alert>
        )}
      </StatementDialogBody>

      <StatementDialogFooter>
        <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
          Hủy
        </Button>
        <Button type="submit" disabled={!isMatch || isPending}>
          Xác nhận khớp
        </Button>
      </StatementDialogFooter>
    </form>
  );
}
