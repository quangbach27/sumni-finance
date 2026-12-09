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

import { CreateFundSourceForm } from './create-fund-source-form';

type CreateFundSourceDialogProps = DialogControlProps;

const TITLE = 'Thêm nguồn quỹ';
const DESCRIPTION = 'Tạo nguồn quỹ mới bằng tiền mặt hoặc tài khoản ngân hàng.';

export function CreateFundSourceDialog({ open, onOpenChange }: CreateFundSourceDialogProps) {
  const isMobile = useIsMobile();
  const createFundSourceForm = <CreateFundSourceForm key="create-fund-source-form" />;

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{TITLE}</DrawerTitle>
            <DrawerDescription>{DESCRIPTION}</DrawerDescription>
          </DrawerHeader>

          <div className="overflow-y-auto px-4">{createFundSourceForm}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>{DESCRIPTION}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[80vh] overflow-y-auto px-1">{createFundSourceForm}</div>
      </DialogContent>
    </Dialog>
  );
}
