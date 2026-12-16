import { Suspense, useId } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useSuspenseQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { ArrowRightIcon, InfoIcon } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import type { FundSource } from '@/entities/fund-sources';
import { type LedgerEntry, ledgerQueries } from '@/entities/ledgers';

import { formatDate } from '@/shared/lib/format-date';
import { formatNumber } from '@/shared/lib/format-money';
import { getErrorMessage } from '@/shared/model/error-message';
import { Badge } from '@/shared/ui/shadcn/badge';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import { FieldError } from '@/shared/ui/shadcn/field';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import { Textarea } from '@/shared/ui/shadcn/textarea';
import { toast } from '@/shared/ui/shadcn/toast';

import { useVoidLedgerEntry } from '../api/use-void-ledger-entry';
import { formatSignedAmount } from '../lib/format-signed-amount';
import {
  VOID_REASON_MAX_LENGTH,
  VOID_REASONS,
  type VoidEntrySchema,
  voidEntrySchema,
} from '../model/void-entry-schema';

import { TagChip } from './tag-chip';
import { VoidSummaryFooterRow, VoidSummaryTable } from './void-summary-table';

type VoidEntryDialogProps = {
  entry: LedgerEntry;
  /** "TCB · 7316" */
  fundSourceLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function VoidEntryDialog({
  entry,
  fundSourceLabel,
  open,
  onOpenChange,
}: VoidEntryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {/* Inside the popup: the form and its queries only exist while the dialog is open. */}
        <VoidEntryForm
          entry={entry}
          fundSourceLabel={fundSourceLabel}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

type VoidEntryFormProps = {
  entry: LedgerEntry;
  fundSourceLabel: string;
  onDone: () => void;
};

function VoidEntryForm({ entry, fundSourceLabel, onDone }: VoidEntryFormProps) {
  const reasonId = useId();
  const helpId = useId();
  const { mutateAsync, isPending } = useVoidLedgerEntry();

  const {
    register,
    control,
    setValue,
    setFocus,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<VoidEntrySchema>({
    resolver: zodResolver(voidEntrySchema),
    defaultValues: { reason: '' },
    mode: 'onChange',
  });
  const reason = useWatch({ control, name: 'reason' });

  const pickReason = (value: string) => {
    setValue('reason', value, { shouldValidate: true, shouldDirty: true });
    if (!value) setFocus('reason');
  };

  const handleFormSubmit = handleSubmit(async ({ reason }) => {
    try {
      await mutateAsync({ entryUuid: entry.uuid, periodUuid: entry.ledgerPeriod.uuid, reason });
    } catch (error) {
      toast.add({
        title: 'Không thể hủy bút toán',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã hủy bút toán', description: entry.description, type: 'success' });
    onDone();
  });

  const isInflow = entry.direction === 'inflow';

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <DialogHeader className="border-b p-6 pr-12">
        <DialogTitle className="text-2xl font-bold">Hủy bút toán</DialogTitle>
        <DialogDescription className="text-base">
          Bút toán không bị xóa. Hệ thống ghi thêm bút toán đảo để giữ lịch sử và số dư.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-6 p-6">
        <div className="bg-muted/50 flex items-center justify-between gap-4 rounded-xl border p-5">
          <div className="min-w-0">
            <p className="truncate font-semibold">{entry.description}</p>
            <p className="text-muted-foreground flex flex-wrap items-center gap-1.5">
              <span>{formatDate(entry.occurredAt)}</span>
              {entry.category && (
                <>
                  <span aria-hidden>·</span>
                  <span>{entry.category.name}</span>
                </>
              )}
              {entry.tag && <TagChip name={entry.tag.name} className="text-sm leading-6" />}
              <span aria-hidden>·</span>
              <span>{fundSourceLabel}</span>
            </p>
          </div>
          <span
            className={cn(
              'shrink-0 text-2xl font-bold tabular-nums',
              isInflow ? 'text-primary' : 'text-destructive',
            )}
          >
            {formatSignedAmount(entry.amount, entry.direction)}
          </span>
        </div>

        <section className="flex flex-col gap-3">
          <h3 className="text-muted-foreground text-sm font-semibold uppercase">Sau khi hủy</h3>
          <VoidSummaryTable
            entry={entry}
            reversalDate="Nay"
            reversalAction={<Badge variant="secondary">Tự tạo</Badge>}
          >
            {/* The period may not be cached yet (e.g. on a fund source page): only this row waits. */}
            <Suspense fallback={<Skeleton className="col-span-full h-12 rounded-none" />}>
              <BalanceChangeRow entry={entry} />
            </Suspense>
          </VoidSummaryTable>
        </section>

        <div className="flex flex-col gap-3">
          <label htmlFor={reasonId} className="font-semibold">
            Lý do hủy <span className="text-destructive">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {[...VOID_REASONS, null].map((value) => {
              const label = value ?? 'Khác';
              const isActive = value !== null && reason === value;

              return (
                <Button
                  key={label}
                  type="button"
                  variant="outline"
                  aria-pressed={isActive}
                  disabled={isPending}
                  onClick={() => pickReason(value ?? '')}
                  className={cn(
                    'h-9 rounded-full px-4',
                    isActive && 'border-primary bg-primary/10 text-primary',
                  )}
                >
                  {label}
                </Button>
              );
            })}
          </div>
          <Textarea
            id={reasonId}
            rows={4}
            maxLength={VOID_REASON_MAX_LENGTH}
            aria-describedby={helpId}
            aria-invalid={errors.reason ? true : undefined}
            disabled={isPending}
            className="min-h-24"
            {...register('reason')}
          />
          <div id={helpId} className="text-muted-foreground flex justify-between gap-3 text-sm">
            <span>Bắt buộc. Lý do, người hủy và thời gian được lưu cùng bút toán.</span>
            <span className="shrink-0 tabular-nums">
              {reason.length}/{VOID_REASON_MAX_LENGTH}
            </span>
          </div>
          <FieldError errors={[errors.reason]} />
        </div>

        <p className="text-muted-foreground flex items-center gap-2">
          <InfoIcon className="size-4 shrink-0" aria-hidden />
          Chỉ hủy được khi kỳ còn mở. Sau khi đóng kỳ, dùng bút toán điều chỉnh.
        </p>
      </div>

      <DialogFooter className="m-0 px-6">
        <DialogClose
          render={<Button type="button" variant="outline" size="lg" disabled={isPending} />}
        >
          Giữ bút toán
        </DialogClose>
        <Button type="submit" variant="destructive" size="lg" disabled={!isValid || isPending}>
          Hủy bút toán
        </Button>
      </DialogFooter>
    </form>
  );
}

/** The fund source balance now → after the reversal. */
function BalanceChangeRow({ entry }: { entry: LedgerEntry }) {
  const { data: period } = useSuspenseQuery(ledgerQueries.detail(entry.ledgerPeriod.uuid));
  const fundSource = period.statements.find(
    (statement) => statement.fundSource.uuid === entry.fundSource.uuid,
  )?.fundSource;

  if (!fundSource) return null;

  const current = fundSource.balance;
  const next = entry.direction === 'inflow' ? current - entry.amount : current + entry.amount;

  return (
    <VoidSummaryFooterRow
      className="bg-primary/10 text-primary"
      label={<span className="font-semibold">Số dư {getFundSourceTitle(fundSource)}</span>}
      value={
        <span className="flex items-center gap-2">
          <span className="text-muted-foreground">{formatNumber(current)}</span>
          <ArrowRightIcon className="size-4" aria-hidden />
          <span className="font-bold">{formatNumber(next)}</span>
        </span>
      }
    />
  );
}

/** "Bui Quang Bach · Ngân hàng TCB" for a bank account, otherwise the name. */
function getFundSourceTitle({ type, name, details }: FundSource) {
  if (type !== 'bank') return name;

  return [details.ownerName, `Ngân hàng ${details.bankShortName ?? name}`].join(' · ');
}
