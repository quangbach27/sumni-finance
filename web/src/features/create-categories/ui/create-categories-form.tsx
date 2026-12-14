import { type Ref, useImperativeHandle, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';

import { getErrorMessage } from '@/shared/model/error-message';
import { Button } from '@/shared/ui/shadcn/button';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/shared/ui/shadcn/table';
import { toast } from '@/shared/ui/shadcn/toast';

import { toUpsertCategoriesRequest } from '../api/to-upsert-categories-request';
import { useUpsertCategories } from '../api/use-upsert-categories';
import {
  type CreateCategoriesSchema,
  createCategoriesSchema,
  emptyCategoryRow,
  isBlankRow,
} from '../model/schema';

import { CategoryRow } from './category-row';
import { ConfirmCategoriesDialog } from './confirm-categories-dialog';
import { DiscardConfirmDialog } from './discard-confirm-dialog';

export type CreateCategoriesFormHandle = {
  /** Same as pressing Hủy: opens the discard confirm when dirty, otherwise calls `onCancel`. */
  requestCancel: () => void;
};

type CreateCategoriesFormProps = {
  /** Initial values. `null`/`undefined` starts with empty rows. */
  defaultValues?: CreateCategoriesSchema | null;
  ref?: Ref<CreateCategoriesFormHandle>;
  onSuccess?: () => void;
  onCancel?: () => void;
};

const INITIAL_ROWS = 3;

const getEmptyValues = (): CreateCategoriesSchema => ({
  rows: Array.from({ length: INITIAL_ROWS }, emptyCategoryRow),
});

export function CreateCategoriesForm({
  defaultValues,
  ref,
  onSuccess,
  onCancel,
}: CreateCategoriesFormProps) {
  const {
    control,
    handleSubmit,
    setFocus,
    formState: { isDirty },
  } = useForm<CreateCategoriesSchema>({
    resolver: zodResolver(createCategoriesSchema),
    defaultValues: defaultValues ?? getEmptyValues(),
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'rows' });
  const rows = useWatch({ control, name: 'rows' });
  const filledCount = rows.filter((row) => !isBlankRow(row)).length;

  const { mutateAsync, isPending } = useUpsertCategories();
  const [discardOpen, setDiscardOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<CreateCategoriesSchema | null>(null);

  const handleCancel = () => {
    if (isDirty) setDiscardOpen(true);
    else onCancel?.();
  };

  useImperativeHandle(ref, () => ({ requestCancel: handleCancel }));

  const handleEnter = (index: number, column: 'name' | 'description') => {
    if (index === fields.length - 1)
      append(emptyCategoryRow()); // focuses the new row's name
    else setFocus(`rows.${index + 1}.${column}`);
  };

  const handleFormSubmit = handleSubmit(({ rows: submitted }) => {
    const filled = submitted.filter((row) => !isBlankRow(row));
    if (filled.length === 0) {
      toast.add({ title: 'Vui lòng nhập ít nhất một danh mục', type: 'error' });
      return;
    }
    setPendingValues({ rows: filled });
  });

  // Not `mutate` callbacks: they are skipped once the form is unmounted.
  const handleConfirm = async (input: CreateCategoriesSchema) => {
    try {
      await mutateAsync(toUpsertCategoriesRequest(input));
    } catch (error) {
      setPendingValues(null);
      toast.add({
        title: 'Không thể thêm danh mục',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: `Đã thêm ${input.rows.length} danh mục`, type: 'success' });
    setPendingValues(null);
    onSuccess?.();
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <div className="max-h-[55vh] overflow-y-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50 [&>*:not(:last-child)]:border-r">
              <TableHead className="w-12 text-center">#</TableHead>
              <TableHead>
                Tên danh mục{' '}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </TableHead>
              <TableHead>Mô tả</TableHead>
              <TableHead>Thẻ (danh mục con)</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Xóa dòng</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((field, index) => (
              <CategoryRow
                key={field.id}
                control={control}
                index={index}
                canRemove={fields.length > 1}
                onRemove={() => remove(index)}
                onEnter={(column) => handleEnter(index, column)}
              />
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="mt-4 flex flex-col gap-2 pb-2 md:flex-row md:items-center md:justify-between">
        <Button type="button" variant="ghost" size="lg" onClick={() => append(emptyCategoryRow())}>
          <Plus data-icon="inline-start" />
          Thêm dòng
        </Button>

        <div className="flex flex-col gap-2 md:flex-row">
          <Button type="button" size="lg" variant="outline" onClick={handleCancel}>
            Hủy
          </Button>
          <Button type="submit" size="lg" disabled={filledCount === 0}>
            Thêm {filledCount} danh mục
          </Button>
        </div>
      </div>

      <DiscardConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onDiscard={() => {
          setDiscardOpen(false);
          onCancel?.();
        }}
      />

      <ConfirmCategoriesDialog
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
