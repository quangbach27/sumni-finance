import { useSuspenseQuery } from '@tanstack/react-query';
import { CheckIcon } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { formatVnd } from '@/shared/lib/format-money';
import { getErrorMessage } from '@/shared/model/error-message';
import { ConfirmLayout, ConfirmPoint } from '@/shared/ui/confirm-layout';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Alert, AlertDescription } from '@/shared/ui/shadcn/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import { toast } from '@/shared/ui/shadcn/toast';

import { useReconcileLedgerPeriod } from '../api/use-reconcile-ledger-period';
import { getTotalSystemBalance } from '../model/statement-balance';

type CompleteReconciliationDialogProps = DialogControlProps & {
  periodUuid: string;
};

export function CompleteReconciliationDialog({
  periodUuid,
  open,
  onOpenChange,
}: CompleteReconciliationDialogProps) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const { mutateAsync, isPending } = useReconcileLedgerPeriod();

  // Not `mutate` callbacks: completing replaces the steps that hold this dialog, and
  // those are skipped once it is unmounted.
  const handleConfirm = async () => {
    try {
      await mutateAsync({ periodUuid });
    } catch (error) {
      toast.add({
        title: 'Không thể hoàn tất đối soát',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã hoàn tất đối soát', description: period.name, type: 'success' });
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <AlertDialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        <ConfirmLayout
          icon={CheckIcon}
          iconClassName="bg-primary/10 text-primary"
          title={`Hoàn tất đối soát ${period.name}?`}
          isPending={isPending}
          action={
            <Button
              type="button"
              size="lg"
              className="px-5 has-data-[icon=inline-start]:pl-4"
              disabled={isPending}
              onClick={handleConfirm}
            >
              <CheckIcon data-icon="inline-start" />
              Hoàn tất đối soát
            </Button>
          }
        >
          <AlertDialogDescription render={<ul />} className="text-foreground flex flex-col gap-2.5">
            <ConfirmPoint>
              <strong>{period.statements.length} nguồn quỹ</strong> đã khớp với sao kê.
            </ConfirmPoint>
            <ConfirmPoint>
              Số dư cuối kỳ được chốt là{' '}
              <strong>{formatVnd(getTotalSystemBalance(period.statements))}</strong>.
            </ConfirmPoint>
          </AlertDialogDescription>

          <Alert
            role="note"
            className="border-warning-border bg-warning-subtle text-warning-foreground px-3.5 py-3"
          >
            <AlertDescription className="text-current">
              Kỳ sẽ bị khóa. Bạn không thể mở lại kỳ hay thay đổi bút toán sau khi hoàn tất.
            </AlertDescription>
          </Alert>
        </ConfirmLayout>
      </AlertDialogContent>
    </AlertDialog>
  );
}
