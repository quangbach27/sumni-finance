import { useRef } from 'react';

import type { FundSourceType } from '@/entities/fund-sources';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import { createLazyDialog, type DialogControlProps } from '@/shared/ui/lazy-dialog';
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

import { CreateFundSourceForm, type CreateFundSourceFormHandle } from './create-fund-source-form';

type CreateFundSourceDialogProps = DialogControlProps & {
  defaultFundSourceType?: FundSourceType;
};

const TITLE = 'Thêm nguồn quỹ';
const DESCRIPTION = 'Tạo nguồn quỹ mới bằng tiền mặt hoặc tài khoản ngân hàng.';

export function CreateFundSourceDialog({
  open,
  onOpenChange,
  defaultFundSourceType,
}: CreateFundSourceDialogProps) {
  const isMobile = useIsMobile();
  const formRef = useRef<CreateFundSourceFormHandle>(null);
  const close = () => onOpenChange(false);

  // Every dismissal (Esc, backdrop, X, swipe) goes through the form's dirty check.
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || !formRef.current) onOpenChange(nextOpen);
    else formRef.current.requestCancel();
  };

  const createFundSourceForm = (
    <CreateFundSourceForm
      key="create-fund-source-form"
      ref={formRef}
      onCancel={close}
      onSuccess={close}
      defaultFundSourceType={defaultFundSourceType}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange} showSwipeHandle>
        <DrawerContent className="max-w-md px-3">
          <DrawerHeader>
            <DrawerTitle>{TITLE}</DrawerTitle>
            <DrawerDescription>{DESCRIPTION}</DrawerDescription>
          </DrawerHeader>

          <div className="overflow-y-auto">{createFundSourceForm}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>{DESCRIPTION}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[80vh] overflow-y-auto">{createFundSourceForm}</div>
      </DialogContent>
    </Dialog>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const CreateFundSourceLazyDialog = createLazyDialog(() =>
  import('./create-fund-source-dialog').then((m) => m.CreateFundSourceDialog),
);
