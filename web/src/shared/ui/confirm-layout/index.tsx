import { cn } from 'cn';
import { CheckIcon, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { AlertDialogClose, AlertDialogTitle } from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';

type ConfirmLayoutProps = {
  icon: LucideIcon;
  iconClassName: string;
  title: string;
  children: ReactNode;
  /** The confirm button. */
  action: ReactNode;
  isPending: boolean;
};

/** Shared look of the confirm dialogs: icon and title, body, footer. Goes inside `AlertDialogContent`. */
export function ConfirmLayout({
  icon: Icon,
  iconClassName,
  title,
  children,
  action,
  isPending,
}: ConfirmLayoutProps) {
  return (
    <>
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-full',
              iconClassName,
            )}
          >
            <Icon className="size-5" aria-hidden />
          </span>
          <AlertDialogTitle className="text-foreground text-xl font-bold">{title}</AlertDialogTitle>
        </div>
        {children}
      </div>

      <div className="flex justify-end gap-2 border-t px-6 py-4">
        <AlertDialogClose
          render={
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="px-5"
              disabled={isPending}
            />
          }
        >
          Hủy
        </AlertDialogClose>
        {action}
      </div>
    </>
  );
}

export function ConfirmPoint({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <CheckIcon className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </li>
  );
}
