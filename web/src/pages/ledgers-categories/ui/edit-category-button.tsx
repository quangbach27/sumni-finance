import { useState } from 'react';

import { EditCategoryDialog } from './edit-category-dialog';
import { PencilButton } from './pencil-button';

export function EditCategoryButton({ categoryUuid }: { categoryUuid: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <PencilButton aria-label="Sửa danh mục" onClick={() => setOpen(true)} />
      <EditCategoryDialog open={open} onOpenChange={setOpen} categoryUuid={categoryUuid} />
    </>
  );
}
