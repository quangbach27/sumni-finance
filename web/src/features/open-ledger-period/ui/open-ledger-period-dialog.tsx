import { useRef } from 'react';

import { XIcon } from 'lucide-react';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Dialog,
  DialogClose,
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

import { OpenLedgerPeriodForm, type OpenLedgerPeriodFormHandle } from './open-ledger-period-form';

const TITLE = 'Mở kỳ mới';
const DESCRIPTION = 'Chỉ một kỳ được mở tại một thời điểm.';

export function OpenLedgerPeriodDialog({ open, onOpenChange }: DialogControlProps) {
  const isMobile = useIsMobile();
  const formRef = useRef<OpenLedgerPeriodFormHandle>(null);
  const close = () => onOpenChange(false);

  // Every dismissal (Esc, backdrop, X, swipe) goes through the form's dirty check.
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen || !formRef.current) onOpenChange(nextOpen);
    else formRef.current.requestCancel();
  };

  const form = (
    <OpenLedgerPeriodForm
      key="open-ledger-period-form"
      ref={formRef}
      onCancel={close}
      onSuccess={close}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange} showSwipeHandle>
        <DrawerContent>
          <DrawerHeader className="pb-1">
            <DrawerTitle className="text-xl font-bold">{TITLE}</DrawerTitle>
            <DrawerDescription>{DESCRIPTION}</DrawerDescription>
          </DrawerHeader>
          {form}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b p-4">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{TITLE}</DialogTitle>
            <DialogDescription>{DESCRIPTION}</DialogDescription>
          </DialogHeader>
          <DialogClose render={<Button variant="ghost" size="icon" aria-label="Đóng" />}>
            <XIcon />
          </DialogClose>
        </div>
        {form}
      </DialogContent>
    </Dialog>
  );
}
