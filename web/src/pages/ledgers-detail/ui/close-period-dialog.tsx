import { useSuspenseQuery } from '@tanstack/react-query';
import { LockKeyholeIcon } from 'lucide-react';

import { ledgerQueries } from '@/entities/ledgers';

import { formatDate } from '@/shared/lib/format-date';
import { toDayInAppZone, todayInAppZone } from '@/shared/lib/iso-date';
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

import { useCloseLedgerPeriod } from '../api/use-close-ledger-period';

type ClosePeriodDialogProps = DialogControlProps & {
  periodUuid: string;
};

export function ClosePeriodDialog({ periodUuid, open, onOpenChange }: ClosePeriodDialogProps) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const { mutateAsync, isPending } = useCloseLedgerPeriod();

  // The close date is the last day of the period, so it still counts as running.
  const isStillRunning = todayInAppZone() <= toDayInAppZone(period.closeDate);

  // Not `mutate` callbacks: closing replaces the steps that hold this dialog, and
  // those are skipped once it is unmounted.
  const handleConfirm = async () => {
    try {
      await mutateAsync({ periodUuid });
    } catch (error) {
      toast.add({
        title: 'Không thể đóng kỳ',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã đóng kỳ', description: period.name, type: 'success' });
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <AlertDialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        <ConfirmLayout
          icon={LockKeyholeIcon}
          iconClassName="bg-primary/10 text-primary"
          title={`Đóng kỳ ${period.name}?`}
          isPending={isPending}
          action={
            <Button
              type="button"
              size="lg"
              className="px-5 has-data-[icon=inline-start]:pl-4"
              disabled={isPending}
              onClick={handleConfirm}
            >
              <LockKeyholeIcon data-icon="inline-start" />
              Đóng kỳ
            </Button>
          }
        >
          <AlertDialogDescription render={<ul />} className="text-foreground flex flex-col gap-2.5">
            <ConfirmPoint>
              <strong>{period.entryCount} bút toán</strong> được khóa. Bạn không thể ghi thêm, sửa
              hay xóa bút toán trong kỳ này.
            </ConfirmPoint>
            <ConfirmPoint>
              Sau khi đóng, đối soát <strong>{period.statements.length} nguồn quỹ</strong> với sao
              kê để hoàn tất kỳ.
            </ConfirmPoint>
            <ConfirmPoint>Có thể mở lại kỳ để chỉnh sửa khi chưa đối soát xong.</ConfirmPoint>
          </AlertDialogDescription>

          {isStillRunning && (
            <Alert
              role="note"
              className="border-warning-border bg-warning-subtle text-warning-foreground px-3.5 py-3"
            >
              <AlertDescription className="text-current">
                Kỳ chưa kết thúc ({formatDate(period.closeDate)}). Bút toán phát sinh sau khi đóng
                sẽ không ghi được vào kỳ này.
              </AlertDescription>
            </Alert>
          )}
        </ConfirmLayout>
      </AlertDialogContent>
    </AlertDialog>
  );
}
