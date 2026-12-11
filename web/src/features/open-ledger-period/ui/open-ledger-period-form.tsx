import { type Ref, useImperativeHandle, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';

import { fundSourceQueries } from '@/entities/fund-sources';

import { getErrorMessage } from '@/shared/model/error-message';
import { DatePicker } from '@/shared/ui/date-picker';
import { FormField } from '@/shared/ui/form-field';
import { Button } from '@/shared/ui/shadcn/button';
import { FieldGroup } from '@/shared/ui/shadcn/field';
import { Input } from '@/shared/ui/shadcn/input';
import { toast } from '@/shared/ui/shadcn/toast';

import { useOpenLedgerPeriod } from '../api/use-open-ledger-period';
import { countPeriodDays, formatPeriodRange } from '../lib/period-range';
import { type OpenLedgerPeriodSchema, openLedgerPeriodSchema } from '../model/schema';
import { useOpenLedgerPeriodDefaultValues } from '../model/use-default-values';

import { ConfirmOpenPeriodDialog } from './confirm-open-period-dialog';
import { DiscardConfirmDialog } from './discard-confirm-dialog';
import { FundSourceSelector } from './fund-source-selector';

const NAME_MAX_LENGTH = 100;

export type OpenLedgerPeriodFormHandle = {
  /** Same as pressing Hủy: opens the discard confirm when dirty, otherwise calls `onCancel`. */
  requestCancel: () => void;
};

type OpenLedgerPeriodFormProps = {
  ref?: Ref<OpenLedgerPeriodFormHandle>;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function OpenLedgerPeriodForm({ ref, onSuccess, onCancel }: OpenLedgerPeriodFormProps) {
  const { defaultValues } = useOpenLedgerPeriodDefaultValues();
  const { data: fundSources } = useSuspenseQuery(fundSourceQueries.list());
  const allUuids = fundSources.map((fundSource) => fundSource.uuid);

  const {
    control,
    handleSubmit,
    setValue,
    trigger,
    formState: { isDirty, isSubmitted },
  } = useForm<OpenLedgerPeriodSchema>({
    resolver: zodResolver(openLedgerPeriodSchema),
    defaultValues: { ...defaultValues, fundSourceUuids: allUuids },
  });

  const [name, openDate, closeDate, fundSourceUuids] = useWatch({
    control,
    name: ['name', 'openDate', 'closeDate', 'fundSourceUuids'],
  });

  const { mutateAsync, isPending } = useOpenLedgerPeriod();
  const [discardOpen, setDiscardOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<OpenLedgerPeriodSchema | null>(null);

  const handleCancel = () => {
    if (isDirty) setDiscardOpen(true);
    else onCancel?.();
  };

  useImperativeHandle(ref, () => ({ requestCancel: handleCancel }));

  const handleFormSubmit = handleSubmit((input) => setPendingValues(input));

  // Not `mutate` callbacks: success replaces the card that holds this form, and
  // those are skipped once the form is unmounted.
  const handleConfirm = async (input: OpenLedgerPeriodSchema) => {
    try {
      await mutateAsync(input);
    } catch (error) {
      setPendingValues(null);
      toast.add({
        title: 'Không thể mở kỳ',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã mở kỳ', description: input.name, type: 'success' });
    setPendingValues(null);
    onSuccess?.();
  };

  const allSelected = fundSourceUuids.length === allUuids.length;

  return (
    <form onSubmit={handleFormSubmit} noValidate className="flex min-h-0 flex-col">
      <div className="min-h-0 overflow-y-auto p-4">
        <FieldGroup className="gap-4">
          <FormField
            control={control}
            name="name"
            label="Tên kỳ"
            required
            labelAction={
              <span className="text-muted-foreground tabular-nums">
                {name.length}/{NAME_MAX_LENGTH}
              </span>
            }
            render={(props) => (
              <Input {...props} maxLength={NAME_MAX_LENGTH} autoComplete="off" className="h-10" />
            )}
          />

          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-2 items-start gap-3">
              <FormField
                control={control}
                name="openDate"
                label="Ngày mở kỳ"
                required
                render={(props) => (
                  <DatePicker
                    {...props}
                    onChange={(date) => {
                      props.onChange(date);
                      // The close date's error depends on this field too.
                      if (isSubmitted) void trigger('closeDate');
                    }}
                  />
                )}
              />
              <FormField
                control={control}
                name="closeDate"
                label="Ngày đóng kỳ"
                required
                render={(props) => <DatePicker {...props} />}
              />
            </div>
            {closeDate >= openDate && (
              <p className="text-muted-foreground">
                {formatPeriodRange(openDate, closeDate)} · {countPeriodDays(openDate, closeDate)}{' '}
                ngày
              </p>
            )}
          </div>

          <FormField
            control={control}
            name="fundSourceUuids"
            label="Nguồn quỹ"
            required
            labelAction={
              <Button
                type="button"
                variant="link"
                className="h-auto p-0"
                onClick={() => {
                  setValue('fundSourceUuids', allSelected ? [] : allUuids, {
                    shouldDirty: true,
                    shouldValidate: isSubmitted,
                  });
                }}
              >
                {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
              </Button>
            }
            render={(props) => <FundSourceSelector {...props} />}
          />
        </FieldGroup>
      </div>

      <div className="bg-muted/50 flex shrink-0 gap-3 border-t p-4 md:justify-end">
        <Button type="button" size="lg" variant="outline" className="px-5" onClick={handleCancel}>
          Hủy
        </Button>
        <Button type="submit" size="lg" className="flex-1 px-5 md:flex-none">
          Mở kỳ
        </Button>
      </div>

      <DiscardConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onDiscard={() => {
          setDiscardOpen(false);
          onCancel?.();
        }}
      />

      <ConfirmOpenPeriodDialog
        values={pendingValues}
        onOpenChange={(open) => {
          if (!open) setPendingValues(null);
        }}
        onConfirm={handleConfirm}
        isPending={isPending}
      />
    </form>
  );
}
