import { type ReactNode, Suspense } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useSuspenseQuery } from '@tanstack/react-query';
import { CalendarIcon, LockIcon } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import { MemberName } from '@/entities/identities';
import { categoryQueries, type LedgerEntry } from '@/entities/ledgers';
import { MemberCombobox, MemberLabel } from '@/entities/members';

import { formatDate, formatDateTime } from '@/shared/lib/format-date';
import { getErrorMessage } from '@/shared/model/error-message';
import { FormField } from '@/shared/ui/form-field';
import { Button } from '@/shared/ui/shadcn/button';
import { ComboboxTrigger } from '@/shared/ui/shadcn/combobox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/shadcn/select';
import { Skeleton } from '@/shared/ui/shadcn/skeleton';
import { Textarea } from '@/shared/ui/shadcn/textarea';
import { toast } from '@/shared/ui/shadcn/toast';

import { useUpdateLedgerEntry } from '../api/use-update-ledger-entry';
import { periodStatusLabels } from '../lib/period-status-labels';
import { type EditEntrySchema, editEntrySchema } from '../model/edit-entry-schema';

import { EntryAmountCard } from './entry-amount-card';

/** The Thẻ select's value for "no tag" (a select item needs a string value). */
const NO_TAG = 'none';

type EditEntryDialogProps = {
  entry: LedgerEntry;
  /** "TCB · 7316" */
  fundSourceLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function EditEntryDialog({
  entry,
  fundSourceLabel,
  open,
  onOpenChange,
}: EditEntryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {/* Inside the popup: the form and its queries only exist while the dialog is open. */}
        <Suspense fallback={<Skeleton className="m-6 h-96 rounded-xl" />}>
          <EditEntryForm
            entry={entry}
            fundSourceLabel={fundSourceLabel}
            onDone={() => onOpenChange(false)}
          />
        </Suspense>
      </DialogContent>
    </Dialog>
  );
}

type EditEntryFormProps = {
  entry: LedgerEntry;
  fundSourceLabel: string;
  onDone: () => void;
};

function EditEntryForm({ entry, fundSourceLabel, onDone }: EditEntryFormProps) {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const { mutateAsync, isPending } = useUpdateLedgerEntry();

  const {
    control,
    setValue,
    handleSubmit,
    formState: { isDirty, isValid },
  } = useForm<EditEntrySchema>({
    resolver: zodResolver(editEntrySchema),
    defaultValues: {
      description: entry.description,
      categoryUuid: entry.category?.uuid ?? '',
      tagUuid: entry.tag?.uuid ?? null,
      member: entry.member ?? null,
    },
    mode: 'onChange',
  });
  const categoryUuid = useWatch({ control, name: 'categoryUuid' });

  const categoryItems = categories.map(({ uuid, name }) => ({ value: uuid, label: name }));
  const tagItems = [
    { value: NO_TAG, label: 'Không có' },
    ...(categories
      .find((category) => category.uuid === categoryUuid)
      ?.subCategories.map(({ uuid, name }) => ({ value: uuid, label: name })) ?? []),
  ];

  const handleFormSubmit = handleSubmit(async ({ description, categoryUuid, tagUuid, member }) => {
    try {
      // A tag is a sub-category; the API takes the most specific one.
      await mutateAsync({
        entryUuid: entry.uuid,
        description,
        categoryUuid: tagUuid ?? categoryUuid,
        memberUuid: member?.uuid ?? null,
      });
    } catch (error) {
      toast.add({
        title: 'Không thể lưu bút toán',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã lưu bút toán', description, type: 'success' });
    onDone();
  });

  const subtitle = [
    formatDate(entry.occurredAt),
    entry.category?.name,
    `Kỳ ${entry.ledgerPeriod.name} ${periodStatusLabels[entry.ledgerPeriod.status]}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <DialogHeader className="p-6 pr-12 pb-0">
        <DialogTitle className="text-2xl font-bold">Sửa bút toán</DialogTitle>
        <DialogDescription className="text-base">{subtitle}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-2">
          <EntryAmountCard entry={entry} />
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <LockIcon className="size-4 shrink-0" aria-hidden />
            Số tiền và nguồn quỹ không sửa được.
          </p>
        </div>

        <FormField
          control={control}
          name="description"
          label="Nội dung"
          render={(props) => (
            <Textarea {...props} rows={3} disabled={isPending} className="min-h-20" />
          )}
        />

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
          <LockedField label="Ngày phát sinh" icon={<CalendarIcon />}>
            {formatDate(entry.occurredAt)}
          </LockedField>

          <LockedField label="Nguồn quỹ" icon={<LockIcon />}>
            {fundSourceLabel}
          </LockedField>

          <FormField
            control={control}
            name="categoryUuid"
            label="Danh mục"
            render={({ id, value, onChange, ...props }) => (
              <Select
                items={categoryItems}
                value={value || null}
                disabled={isPending}
                onValueChange={(next) => {
                  if (!next || next === value) return;
                  onChange(next);
                  // A tag belongs to one category, so changing the category drops it.
                  setValue('tagUuid', null, { shouldDirty: true });
                }}
              >
                <SelectTrigger id={id} aria-invalid={props['aria-invalid']} className="h-10 w-full">
                  <SelectValue placeholder="Chọn danh mục" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {categoryItems.map((item) => (
                    <SelectItem key={item.value} value={item.value} className="py-2">
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />

          <FormField
            control={control}
            name="tagUuid"
            label="Thẻ"
            render={({ id, value, onChange }) => (
              <Select
                items={tagItems}
                value={value ?? NO_TAG}
                disabled={isPending || tagItems.length === 1}
                onValueChange={(next) => onChange(!next || next === NO_TAG ? null : next)}
              >
                <SelectTrigger id={id} className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {tagItems.map((item) => (
                    <SelectItem key={item.value} value={item.value} className="py-2">
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />

          <FormField
            control={control}
            name="member"
            label="Thành viên"
            render={({ id, value, onChange }) => (
              <MemberCombobox
                value={value}
                onChange={onChange}
                clearLabel="Bỏ gán"
                disabled={isPending}
              >
                <ComboboxTrigger
                  id={id}
                  className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-2.5 text-sm outline-none focus-visible:ring-3 disabled:opacity-50"
                >
                  {value ? (
                    <MemberLabel member={value} />
                  ) : (
                    <span className="text-muted-foreground">Không có</span>
                  )}
                </ComboboxTrigger>
              </MemberCombobox>
            )}
          />
        </div>
      </div>

      <DialogFooter className="m-0 items-center px-6 sm:justify-between">
        <p className="text-muted-foreground text-sm">
          Ghi bởi <MemberName userId={entry.createdBy} /> · {formatDateTime(entry.createdAt)}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <DialogClose
            render={<Button type="button" variant="outline" size="lg" disabled={isPending} />}
          >
            Hủy
          </DialogClose>
          <Button type="submit" size="lg" disabled={!isDirty || !isValid || isPending}>
            Lưu thay đổi
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}

/** A value that can't be edited, shown where an input would be. */
function LockedField({
  label,
  icon,
  children,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div
        aria-readonly
        className="bg-muted/50 text-muted-foreground flex h-10 items-center gap-2 rounded-lg border px-3 text-sm [&_svg]:size-4 [&_svg]:shrink-0"
      >
        {icon}
        <span className="truncate">{children}</span>
      </div>
    </div>
  );
}
