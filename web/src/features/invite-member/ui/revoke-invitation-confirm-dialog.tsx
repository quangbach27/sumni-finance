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

type RevokeInvitationConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
  isPending: boolean;
  onConfirm: () => void;
};

export function RevokeInvitationConfirmDialog({
  open,
  onOpenChange,
  email,
  isPending,
  onConfirm,
}: RevokeInvitationConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <AlertDialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="flex gap-4 p-6">
          <div className="bg-destructive/10 text-destructive flex size-11 shrink-0 items-center justify-center rounded-full">
            <TriangleAlert className="size-5" />
          </div>
          <div className="flex flex-col gap-2">
            <AlertDialogTitle className="text-lg font-semibold">Thu hồi lời mời?</AlertDialogTitle>
            <AlertDialogDescription>
              Liên kết đã gửi tới <strong className="text-foreground">{email}</strong> sẽ không còn
              dùng được. Bạn có thể mời lại sau.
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
            Thu hồi lời mời
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
