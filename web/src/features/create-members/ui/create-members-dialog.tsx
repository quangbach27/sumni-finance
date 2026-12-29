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

import { CreateMembersForm, type CreateMembersFormHandle } from './create-members-form';

const TITLE = 'Nhập danh sách thành viên';
const DESCRIPTION = (
  <>
    Nhập từng dòng, hoặc <strong>dán từ Google Sheets / Excel</strong> vào ô Họ và tên: các cột Họ
    và tên, Tên hay gọi, Nhóm sẽ tự điền vào nhiều dòng.
  </>
);

export function CreateMembersDialog({ open, onOpenChange }: DialogControlProps) {
  const isMobile = useIsMobile();
  const formRef = useRef<CreateMembersFormHandle>(null);
  const close = () => onOpenChange(false);

  const handleOpenChange = (nextOpen: boolean, details: { reason: string; cancel: () => void }) => {
    // Esc in a cell being edited only ends the editing.
    if (details.reason === 'escape-key' && formRef.current?.tookEscape()) {
      details.cancel();
      return;
    }
    // Every dismissal (Esc, backdrop, X, swipe) goes through the form's unsaved input check.
    if (nextOpen || !formRef.current) onOpenChange(nextOpen);
    else formRef.current.requestCancel();
  };

  const form = <CreateMembersForm ref={formRef} onCancel={close} onSuccess={close} />;

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange} showSwipeHandle>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{TITLE}</DrawerTitle>
            <DrawerDescription>{DESCRIPTION}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto p-4">{form}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{TITLE}</DialogTitle>
          <DialogDescription>{DESCRIPTION}</DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}
