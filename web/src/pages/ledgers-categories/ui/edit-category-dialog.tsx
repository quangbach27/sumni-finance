import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/shared/ui/shadcn/drawer';

import { EditCategoryForm } from './edit-category-form';

type EditCategoryDialogProps = DialogControlProps & {
  categoryUuid: string;
};

const TITLE = 'Sửa danh mục';
const DESCRIPTION = 'Đổi tên cập nhật ở các bút toán đã ghi, không làm đổi số tiền.';

export function EditCategoryDialog({ open, onOpenChange, categoryUuid }: EditCategoryDialogProps) {
  const isMobile = useIsMobile();
  const close = () => onOpenChange(false);

  // The form unmounts with the dialog, so it always starts from the latest category.
  const form = <EditCategoryForm categoryUuid={categoryUuid} onSuccess={close} onCancel={close} />;

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="px-3">
          <DrawerHeader>
            <DrawerTitle>{TITLE}</DrawerTitle>
            <DrawerDescription>{DESCRIPTION}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto">{form}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>{DESCRIPTION}</DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}
