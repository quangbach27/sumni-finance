import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { useUpsertCategories } from '@/features/create-categories';

import { getErrorMessage } from '@/shared/model/error-message';
import { FormField } from '@/shared/ui/form-field';
import { Button } from '@/shared/ui/shadcn/button';
import { FieldGroup } from '@/shared/ui/shadcn/field';
import { Input } from '@/shared/ui/shadcn/input';
import { toast } from '@/shared/ui/shadcn/toast';

import { updateCategory } from '../lib/build-update-request';
import { useCategory } from '../lib/use-category';
import { type EditCategorySchema, editCategorySchema } from '../model/edit-category-schema';

type EditCategoryFormProps = {
  categoryUuid: string;
  onSuccess: () => void;
  onCancel: () => void;
};

export function EditCategoryForm({ categoryUuid, onSuccess, onCancel }: EditCategoryFormProps) {
  const category = useCategory(categoryUuid);
  const { mutateAsync, isPending } = useUpsertCategories();

  const { control, handleSubmit } = useForm<EditCategorySchema>({
    resolver: zodResolver(editCategorySchema),
    defaultValues: { name: category?.name ?? '', description: category?.description ?? '' },
  });

  if (!category) return null;

  const onSubmit = handleSubmit(async (input) => {
    try {
      await mutateAsync(updateCategory(category, input));
    } catch (error) {
      toast.add({
        title: 'Không thể cập nhật danh mục',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    toast.add({ title: 'Đã cập nhật danh mục', type: 'success' });
    onSuccess();
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup className="gap-4">
        <FormField
          control={control}
          name="name"
          label="Tên danh mục"
          required
          render={(props) => <Input {...props} />}
        />
        <FormField
          control={control}
          name="description"
          label="Mô tả"
          render={(props) => <Input {...props} />}
        />
      </FieldGroup>

      <div className="mt-4 flex flex-col-reverse gap-2 pb-2 md:flex-row md:justify-end">
        <Button type="button" size="lg" variant="outline" onClick={onCancel} disabled={isPending}>
          Hủy
        </Button>
        <Button type="submit" size="lg" disabled={isPending}>
          Lưu
        </Button>
      </div>
    </form>
  );
}
