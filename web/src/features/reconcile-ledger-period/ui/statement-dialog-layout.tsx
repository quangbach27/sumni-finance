import { XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/shared/ui/shadcn/drawer';

type StatementDialogProps = DialogControlProps & {
  title: string;
  description: string;
  children: ReactNode;
};

const headerClass = 'flex items-start justify-between gap-4 px-6 pt-6 pb-5';
const titleClass = 'text-foreground text-xl leading-tight font-bold';

const closeButton = (
  <Button type="button" variant="ghost" size="icon" className="-mt-1 -mr-2" aria-label="Đóng" />
);

/** A dialog on wide screens, a bottom sheet on phones. */
export function StatementDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: StatementDialogProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent>
          <div className={headerClass}>
            <div className="flex min-w-0 flex-col gap-1">
              <DrawerTitle className={titleClass}>{title}</DrawerTitle>
              <DrawerDescription>{description}</DrawerDescription>
            </div>
            <DrawerClose render={closeButton}>
              <XIcon />
            </DrawerClose>
          </div>
          {children}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-lg"
      >
        <div className={headerClass}>
          <div className="flex min-w-0 flex-col gap-1">
            <DialogTitle className={titleClass}>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </div>
          <DialogClose render={closeButton}>
            <XIcon />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function StatementDialogBody({ children }: { children: ReactNode }) {
  return (
    <div className="text-foreground flex min-h-0 flex-col gap-5 overflow-y-auto overscroll-contain px-6 pb-5">
      {children}
    </div>
  );
}

/** Pass the main button last: it ends up rightmost, or on top when stacked on phones. */
export function StatementDialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col-reverse gap-2 border-t px-6 py-4 *:h-11 md:flex-row md:justify-end md:*:h-9 md:*:px-5">
      {children}
    </div>
  );
}
