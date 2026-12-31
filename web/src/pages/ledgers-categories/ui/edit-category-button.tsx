import { toast } from '@/shared/ui/shadcn/toast';

import { EditCategoryLazyDialog } from './edit-category-lazy-dialog';
import { PencilButton } from './pencil-button';

export function EditCategoryButton({ categoryUuid }: { categoryUuid: string }) {
  return (
    <EditCategoryLazyDialog
      onLoadError={() => toast.add({ title: 'Không thể tải, vui lòng thử lại', type: 'error' })}
      dialogProps={{ categoryUuid }}
      renderTrigger={(props) => <PencilButton {...props} aria-label="Sửa danh mục" />}
    />
  );
}
