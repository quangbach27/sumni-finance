import { TriangleAlert } from 'lucide-react';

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
        <div className="flex size-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <TriangleAlert className="size-6" />
        </div>
        <div className="flex flex-col gap-2">
          <AlertDialogTitle className="text-xl">Hủy thêm thành viên?</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Thông tin bạn đã nhập sẽ không được lưu. Bạn có chắc muốn thoát không?
          </AlertDialogDescription>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <AlertDialogClose render={<Button size="lg" className="text-base" />}>
            Tiếp tục chỉnh sửa
          </AlertDialogClose>
          <Button variant="destructive" size="lg" className="text-base" onClick={onDiscard}>
            Hủy bỏ
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
