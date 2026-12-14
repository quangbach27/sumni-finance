import { useState } from 'react';

import { useUpsertCategories } from '@/features/create-categories';

import { getErrorMessage } from '@/shared/model/error-message';
import { Button } from '@/shared/ui/shadcn/button';
import { Input } from '@/shared/ui/shadcn/input';
import { toast } from '@/shared/ui/shadcn/toast';

import { addSubCategory } from '../lib/build-update-request';
import { useCategory } from '../lib/use-category';

export function AddSubCategoryForm({ categoryUuid }: { categoryUuid: string }) {
  const category = useCategory(categoryUuid);
  const { mutateAsync, isPending } = useUpsertCategories();
  const [draft, setDraft] = useState('');

  if (!category) return null;

  const name = draft.trim();

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name || isPending) return;

    if (category.subCategories.some((s) => s.name.trim().toLowerCase() === name.toLowerCase())) {
      toast.add({ title: 'Tên thẻ bị trùng', type: 'error' });
      return;
    }

    try {
      await mutateAsync(addSubCategory(category, name));
    } catch (error) {
      toast.add({
        title: 'Không thể thêm thẻ',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
      return;
    }

    setDraft('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 md:px-6" noValidate>
      <Input
        aria-label="Tên thẻ mới"
        placeholder="Nhập tên thẻ mới…"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button type="submit" size="lg" disabled={!name || isPending}>
        Thêm
      </Button>
    </form>
  );
}
