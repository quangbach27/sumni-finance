import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';

type DiscardConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
};

export function DiscardConfirmDialog({ open, onOpenChange, onDiscard }: DiscardConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <div className="flex flex-col gap-2">
          <AlertDialogTitle className="text-xl">Hủy mở kỳ?</AlertDialogTitle>
          <AlertDialogDescription>Thông tin bạn đã nhập sẽ không được lưu.</AlertDialogDescription>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AlertDialogClose render={<Button variant="outline" size="lg" />}>
            Tiếp tục nhập
          </AlertDialogClose>
          <Button
            type="button"
            size="lg"
            className="bg-destructive hover:bg-destructive/90 text-white"
            onClick={onDiscard}
          >
            Hủy mở kỳ
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
