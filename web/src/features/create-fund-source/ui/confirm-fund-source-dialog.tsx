import { Banknote, Landmark } from 'lucide-react';

import { formatVnd } from '@/shared/lib/format-money';
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';

import type { CreateFundSourceSchema } from '../model/schema';

type ConfirmFundSourceDialogProps = {
  values: CreateFundSourceSchema | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (values: CreateFundSourceSchema) => void;
  isPending?: boolean;
};

const groupDigits = (value: string) => value.replace(/\s/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-3 last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}

export function ConfirmFundSourceDialog({
  values,
  onOpenChange,
  onConfirm,
  isPending,
}: ConfirmFundSourceDialogProps) {
  // Keep last values rendered while the close animation runs.
  const isBank = values?.type === 'bank';

  return (
    <AlertDialog open={values !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        {values && (
          <>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle className="text-xl">Xác nhận thêm nguồn quỹ</AlertDialogTitle>
              <AlertDialogDescription>Kiểm tra lại thông tin trước khi tạo.</AlertDialogDescription>
            </div>

            <div className="bg-primary/10 flex flex-col gap-1 rounded-2xl p-4">
              <div className="text-primary flex items-center gap-2 font-medium">
                {isBank ? <Landmark className="size-4" /> : <Banknote className="size-4" />}
                {isBank ? 'Ngân hàng' : 'Tiền mặt'}
              </div>
              <span className="text-muted-foreground">Số dư ban đầu</span>
              <span className="text-2xl font-bold">{formatVnd(values.startBalance)}</span>
            </div>

            <div className="flex flex-col">
              {values.type === 'bank' ? (
                <>
                  <Row label="Ngân hàng" value={values.bank.shortName} />
                  <Row label="Chủ tài khoản" value={values.ownerName} />
                  <Row label="Số tài khoản" value={groupDigits(values.accountNumber)} />
                </>
              ) : (
                <Row label="Người giữ tiền" value={values.ownerName} />
              )}
              <Row label="Tên nguồn quỹ" value={values.name} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <AlertDialogClose
                render={<Button variant="outline" size="lg" disabled={isPending} />}
              >
                Kiểm tra lại
              </AlertDialogClose>
              <Button
                type="button"
                size="lg"
                disabled={isPending}
                onClick={() => onConfirm(values)}
              >
                Xác nhận
              </Button>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
