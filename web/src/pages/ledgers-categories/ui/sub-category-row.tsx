import { useRef, useState } from 'react';

import { useUpsertCategories } from '@/features/create-categories';

import { getErrorMessage } from '@/shared/model/error-message';
import { Input } from '@/shared/ui/shadcn/input';
import { toast } from '@/shared/ui/shadcn/toast';
import { TagChip } from '@/shared/ui/tag-chip';

import { renameSubCategory } from '../lib/build-update-request';
import { useCategory } from '../lib/use-category';

import { PencilButton } from './pencil-button';

type SubCategoryRowProps = {
  categoryUuid: string;
  subCategoryUuid: string;
};

export function SubCategoryRow({ categoryUuid, subCategoryUuid }: SubCategoryRowProps) {
  const category = useCategory(categoryUuid);
  const subCategory = category?.subCategories.find((s) => s.uuid === subCategoryUuid);
  const { mutateAsync } = useUpsertCategories();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const savingRef = useRef(false);

  if (!category || !subCategory) return null;

  const startEditing = () => {
    setDraft(subCategory.name);
    setEditing(true);
  };

  const save = async (source: 'enter' | 'blur') => {
    if (savingRef.current) return;

    const name = draft.trim();
    if (!name || name === subCategory.name) {
      setEditing(false);
      return;
    }

    const isDuplicate = category.subCategories.some(
      (s) => s.uuid !== subCategory.uuid && s.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (isDuplicate) {
      if (source === 'enter') toast.add({ title: 'Tên thẻ bị trùng', type: 'error' });
      else setEditing(false);
      return;
    }

    savingRef.current = true;
    try {
      await mutateAsync(renameSubCategory(category, subCategory, name));
      setEditing(false);
    } catch (error) {
      toast.add({
        title: 'Không thể cập nhật thẻ',
        description: <span className="whitespace-pre-line">{getErrorMessage(error)}</span>,
        type: 'error',
      });
    } finally {
      savingRef.current = false;
    }
  };

  return (
    <li className="flex items-center justify-between gap-3 border-b px-5 py-3 md:px-6">
      {editing ? (
        <Input
          autoFocus
          aria-label={`Sửa thẻ ${subCategory.name}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => save('blur')}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void save('enter');
            } else if (event.key === 'Escape') {
              event.stopPropagation();
              setEditing(false);
            }
          }}
        />
      ) : (
        <>
          <TagChip>{subCategory.name}</TagChip>
          <PencilButton aria-label={`Sửa thẻ ${subCategory.name}`} onClick={startEditing} />
        </>
      )}
    </li>
  );
}
