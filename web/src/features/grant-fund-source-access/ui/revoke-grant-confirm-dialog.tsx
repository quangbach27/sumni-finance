import { TriangleAlert } from 'lucide-react';

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import { Spinner } from '@/shared/ui/shadcn/spinner';

type RevokeGrantConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberName: string;
  fundSourceLabel: string;
  isPending: boolean;
  onConfirm: () => void;
};

export function RevokeGrantConfirmDialog({
  open,
  onOpenChange,
  memberName,
  fundSourceLabel,
  isPending,
  onConfirm,
}: RevokeGrantConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="flex gap-4 p-6">
          <div className="bg-destructive/10 text-destructive flex size-11 shrink-0 items-center justify-center rounded-full">
            <TriangleAlert className="size-5" />
          </div>
          <div className="flex flex-col gap-2">
            <AlertDialogTitle className="text-lg font-semibold">
              Thu hồi quyền ghi bút toán?
            </AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="text-foreground">{memberName}</strong> sẽ không còn ghi, sửa hoặc
              hủy bút toán của quỹ <strong className="text-foreground">{fundSourceLabel}</strong>.
              Bút toán đã ghi được giữ nguyên.
            </AlertDialogDescription>
          </div>
        </div>
        <div className="bg-muted/50 flex justify-end gap-2 border-t px-6 py-4">
          <AlertDialogClose render={<Button variant="outline" size="lg" disabled={isPending} />}>
            Hủy
          </AlertDialogClose>
          <Button
            size="lg"
            className="bg-destructive hover:bg-destructive/90 text-white"
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending && <Spinner />}
            Thu hồi quyền
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
