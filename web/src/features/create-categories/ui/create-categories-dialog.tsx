import { useRef } from 'react';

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

import type { CreateCategoriesSchema } from '../model/schema';

import { CreateCategoriesForm, type CreateCategoriesFormHandle } from './create-categories-form';

type CreateCategoriesDialogProps = DialogControlProps & {
  /** Initial form values. `null`/`undefined` starts with empty rows. */
  defaultValues?: CreateCategoriesSchema | null;
};

const TITLE = 'Thêm danh mục';
const DESCRIPTION = 'Nhập nhiều danh mục một lần. Dòng trống sẽ được bỏ qua.';

export function CreateCategoriesDialog({
  open,
  onOpenChange,
  defaultValues,
}: CreateCategoriesDialogProps) {
  const isMobile = useIsMobile();
  const formRef = useRef<CreateCategoriesFormHandle>(null);
  const close = () => onOpenChange(false);

  // Every dismissal (Esc, backdrop, X, swipe) goes through the form's dirty check.
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || !formRef.current) onOpenChange(nextOpen);
    else formRef.current.requestCancel();
  };

  const form = (
    <CreateCategoriesForm
      key="create-categories-form"
      ref={formRef}
      defaultValues={defaultValues}
      onCancel={close}
      onSuccess={close}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange} showSwipeHandle>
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>{DESCRIPTION}</DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}
