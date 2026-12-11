import { type Ref, useImperativeHandle, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Sparkles } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import type { FundSourceType } from '@/entities/fund-sources';

import { getErrorMessage } from '@/shared/model/error-message';
import { FormField } from '@/shared/ui/form-field';
import { MoneyInput } from '@/shared/ui/money-input';
import { Button } from '@/shared/ui/shadcn/button';
import { FieldGroup } from '@/shared/ui/shadcn/field';
import { Input } from '@/shared/ui/shadcn/input';
import { Separator } from '@/shared/ui/shadcn/separator';
import { toast } from '@/shared/ui/shadcn/toast';

import { useCreateFundSource } from '../api/use-create-fund-source';
import { type CreateFundSourceSchema, createFundSourceSchema } from '../model/schema';

import { BankCombobox } from './bank-combobox';
import { ConfirmFundSourceDialog } from './confirm-fund-source-dialog';
import { DiscardConfirmDialog } from './discard-confirm-dialog';
import { FundSourceTypeToggle } from './fund-source-type-toggle';

const baseDefaults = {
  name: '',
  ownerName: '',
  startBalance: 0,
  currency: 'VND',
} as const;

const getDefaultValues = (type: FundSourceType): CreateFundSourceSchema =>
  type === 'bank'
    ? {
        ...baseDefaults,
        type: 'bank',
        accountNumber: '',
        bank: { code: '', bin: 0, shortName: '' },
      }
    : { ...baseDefaults, type: 'cash' };

function buildSuggestedName(input: {
  type: FundSourceType;
  ownerName?: string;
  bankShortName?: string;
  accountNumber?: string;
}) {
  const owner = input.ownerName?.trim();

  if (input.type === 'cash') {
    return owner ? `Cash · ${owner}` : '';
  }

  const last3 = input.accountNumber?.trim().slice(-3);
  if (!input.bankShortName || !last3) return '';

  const account = `${input.bankShortName} *${last3}`;
  return owner ? `${account} · ${owner}` : account;
}

export type CreateFundSourceFormHandle = {
  /** Same as pressing Hủy: opens the discard confirm when dirty, otherwise calls `onCancel`. */
  requestCancel: () => void;
};

type CreateFundSourceFormProps = {
  defaultFundSourceType?: FundSourceType;
  ref?: Ref<CreateFundSourceFormHandle>;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function CreateFundSourceForm({
  defaultFundSourceType = 'bank',
  ref,
  onSuccess,
  onCancel,
}: CreateFundSourceFormProps) {
  const {
    control,
    reset,
    handleSubmit,
    setValue,
    formState: { isDirty },
  } = useForm<CreateFundSourceSchema>({
    resolver: zodResolver(createFundSourceSchema),
    defaultValues: getDefaultValues(defaultFundSourceType),
  });

  const fsType = useWatch({ control: control, name: 'type' });
  const bankShortName = useWatch({ control: control, name: 'bank.shortName' });
  const accountNumber = useWatch({ control: control, name: 'accountNumber' });
  const ownerName = useWatch({
    control: control,
    name: 'ownerName',
  });

  const { mutateAsync, isPending } = useCreateFundSource();
  const [discardOpen, setDiscardOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<CreateFundSourceSchema | null>(null);

  const suggestedName = buildSuggestedName({
    type: fsType,
    ownerName,
    bankShortName,
    accountNumber,
  });

  const handleCancel = () => {
    if (isDirty) setDiscardOpen(true);
    else onCancel?.();
  };

  useImperativeHandle(ref, () => ({ requestCancel: handleCancel }));

  const handleFormSubmit = handleSubmit((input) => setPendingValues(input));

  // Not `mutate` callbacks: adding the first fund source can replace the view that
  // holds this form, and those are skipped once the form is unmounted.
  const handleConfirm = async (input: CreateFundSourceSchema) => {
    try {
      await mutateAsync(input);
    } catch (error) {
      setPendingValues(null);
      toast.add({
        title: 'Không thể thêm nguồn quỹ',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã thêm nguồn quỹ', description: input.name, type: 'success' });
    setPendingValues(null);
    onSuccess?.();
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <FieldGroup className="gap-2">
        <FormField
          control={control}
          name="type"
          label="Loại"
          render={(props) => (
            <FundSourceTypeToggle
              {...props}
              onChange={(nextFsType) => {
                if (nextFsType === fsType) return;

                props.onChange(fsType);
                reset(getDefaultValues(nextFsType));
              }}
            />
          )}
        />

        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {fsType === 'bank' ? 'Chi tiết ngân hàng' : 'Chi tiết tiền mặt'}
        </p>

        {fsType === 'cash' && (
          <FormField
            control={control}
            label="Người giữ tiền"
            required
            name="ownerName"
            description="Người chịu trách nhiệm giữ tiền mặt"
            render={(props) => <Input {...props} className="h-10" />}
          />
        )}

        {fsType === 'bank' && (
          <>
            <FormField
              control={control}
              label="Ngân hàng"
              required
              name="bank.code"
              render={(props) => (
                <div>
                  <BankCombobox
                    value={props.value}
                    onChange={(bank) => {
                      props.onChange(bank.code);
                      setValue('bank.bin', Number(bank.bin));
                      setValue('bank.shortName', bank.shortName);
                    }}
                    placeholder="Chọn ngân hàng"
                    invalid={props['aria-invalid']}
                    required={props['aria-required']}
                  />
                </div>
              )}
            />

            <div className="flex flex-col gap-4 sm:flex-row">
              <FormField
                control={control}
                label="Chủ tài khoản"
                required
                name="ownerName"
                render={(props) => <Input {...props} />}
              />
              <FormField
                control={control}
                label="Số tài khoản"
                required
                name="accountNumber"
                render={(props) => <Input {...props} />}
              />
            </div>
          </>
        )}

        <FormField
          control={control}
          label="Số dư ban đầu"
          required
          name="startBalance"
          render={(props) => <MoneyInput {...props} />}
        />

        <FormField
          control={control}
          label="Tên nguồn quỹ"
          required
          labelAction={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="text-primary rounded-full"
              disabled={!suggestedName}
              onClick={() => {
                setValue('name', suggestedName, { shouldDirty: true, shouldValidate: true });
              }}
            >
              <Sparkles data-icon="inline-start" />
              Tạo tên gợi ý
            </Button>
          }
          name="name"
          render={(props) => <Input {...props} />}
        />
      </FieldGroup>

      <Separator className="my-2" />

      {/* pb-1: Button presses with translate-y-px; without room below, it overflows the scroll box and flashes a scrollbar */}
      <div className="flex flex-col gap-2 pb-2 md:flex-row md:justify-end">
        <Button type="button" size="lg" variant="destructive" onClick={handleCancel}>
          Hủy
        </Button>
        <Button type="submit" size="lg">
          Thêm nguồn quỹ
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

      <ConfirmFundSourceDialog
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
