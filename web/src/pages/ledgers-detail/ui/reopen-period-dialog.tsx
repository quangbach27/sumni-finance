import { zodResolver } from '@hookform/resolvers/zod';
import { useSuspenseQuery } from '@tanstack/react-query';
import { LockKeyholeOpenIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ledgerQueries } from '@/entities/ledgers';

import { getErrorMessage } from '@/shared/model/error-message';
import { ConfirmLayout, ConfirmPoint } from '@/shared/ui/confirm-layout';
import { FormField } from '@/shared/ui/form-field';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Alert, AlertDescription } from '@/shared/ui/shadcn/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import { Textarea } from '@/shared/ui/shadcn/textarea';
import { toast } from '@/shared/ui/shadcn/toast';

import { useReopenLedgerPeriod } from '../api/use-reopen-ledger-period';
import {
  REOPEN_REASON_MAX_LENGTH,
  type ReopenPeriodSchema,
  reopenPeriodSchema,
} from '../model/reopen-period-schema';

type ReopenPeriodDialogProps = DialogControlProps & {
  periodUuid: string;
};

export function ReopenPeriodDialog({ periodUuid, open, onOpenChange }: ReopenPeriodDialogProps) {
  const { mutateAsync, isPending } = useReopenLedgerPeriod();

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <AlertDialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {/* Inside the popup, so the typed reason is dropped when the dialog closes. */}
        <ReopenPeriodForm
          periodUuid={periodUuid}
          isPending={isPending}
          onReopen={(reason) => mutateAsync({ periodUuid, reason })}
          onDone={() => onOpenChange(false)}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}

type ReopenPeriodFormProps = {
  periodUuid: string;
  isPending: boolean;
  onReopen: (reason: string) => Promise<unknown>;
  onDone: () => void;
};

function ReopenPeriodForm({ periodUuid, isPending, onReopen, onDone }: ReopenPeriodFormProps) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(periodUuid));
  const reconciledCount = period.statements.filter((statement) => statement.reconciledAt).length;

  const {
    control,
    handleSubmit,
    formState: { isValid },
  } = useForm<ReopenPeriodSchema>({
    resolver: zodResolver(reopenPeriodSchema),
    defaultValues: { reason: '' },
    mode: 'onChange',
  });

  const handleFormSubmit = handleSubmit(async ({ reason }) => {
    try {
      await onReopen(reason);
    } catch (error) {
      toast.add({
        title: 'Không thể mở lại kỳ',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã mở lại kỳ', description: period.name, type: 'success' });
    onDone();
  });

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <ConfirmLayout
        icon={LockKeyholeOpenIcon}
        iconClassName="bg-destructive/10 text-destructive"
        title={`Mở lại kỳ ${period.name}?`}
        isPending={isPending}
        action={
          <Button
            type="submit"
            size="lg"
            className="bg-destructive hover:bg-destructive/90 px-5 text-white has-data-[icon=inline-start]:pl-4"
            disabled={!isValid || isPending}
          >
            <LockKeyholeOpenIcon data-icon="inline-start" />
            Mở lại kỳ
          </Button>
        }
      >
        {reconciledCount > 0 && (
          <Alert
            role="note"
            variant="destructive"
            className="border-destructive/30 bg-destructive/10 px-3.5 py-3"
          >
            <AlertDescription>
              <strong>Kết quả đối soát sẽ bị xóa.</strong> {reconciledCount}/
              {period.statements.length} nguồn quỹ đã khớp sẽ phải đối soát lại sau khi đóng kỳ.
            </AlertDescription>
          </Alert>
        )}

        <AlertDialogDescription render={<ul />} className="text-foreground flex flex-col gap-2.5">
          <ConfirmPoint>Bạn ghi, sửa hoặc xóa được bút toán trong kỳ này trở lại.</ConfirmPoint>
          <ConfirmPoint>Bút toán đã ghi vẫn được giữ nguyên.</ConfirmPoint>
        </AlertDialogDescription>

        <FormField
          control={control}
          name="reason"
          label="Lý do mở lại"
          required
          render={(props) => (
            <Textarea
              {...props}
              maxLength={REOPEN_REASON_MAX_LENGTH}
              placeholder="Ví dụ: cần sửa bút toán ngày 10/12"
              disabled={isPending}
            />
          )}
        />
      </ConfirmLayout>
    </form>
  );
}
