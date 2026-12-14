import type { ReactNode } from 'react';

import { cn } from 'cn';

import { formatNumber } from '@/shared/lib/format-money';
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/shared/ui/shadcn/alert-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import { Spinner } from '@/shared/ui/shadcn/spinner';

type ConfirmSaveDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending: boolean;
  entryCount: number;
  fundSourceName?: string;
  currentBalance: number;
  totalInflow: number;
  totalOutflow: number;
};

function Row({
  label,
  className,
  children,
}: {
  label: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-3 last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('font-bold tabular-nums', className)}>{children}</span>
    </div>
  );
}

/** Last look at the balance effect before entries are posted (they cannot be edited later). */
export function ConfirmSaveDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending,
  entryCount,
  fundSourceName,
  currentBalance,
  totalInflow,
  totalOutflow,
}: ConfirmSaveDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <div className="flex flex-col gap-2">
          <AlertDialogTitle className="text-xl">
            Ghi {entryCount} bút toán vào {fundSourceName}?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Bút toán đã ghi không thể sửa. Sai sót được xử lý bằng bút toán đảo.
          </AlertDialogDescription>
        </div>
        <div className="flex flex-col text-base">
          <Row label={`Số dư hiện tại của ${fundSourceName}`}>{formatNumber(currentBalance)}</Row>
          <Row label="Thu vào (Nợ)" className="text-primary">
            +{formatNumber(totalInflow)}
          </Row>
          <Row label="Chi ra (Có)" className="text-destructive">
            −{formatNumber(totalOutflow)}
          </Row>
          <Row label="Số dư sau khi ghi">
            {formatNumber(currentBalance + totalInflow - totalOutflow)}
          </Row>
        </div>
        <div className="flex justify-end gap-2">
          <AlertDialogClose
            render={
              <Button variant="outline" size="lg" className="text-base" disabled={isPending} />
            }
          >
            Huỷ
          </AlertDialogClose>
          <Button size="lg" className="text-base" disabled={isPending} onClick={onConfirm}>
            {isPending && <Spinner data-icon="inline-start" />}
            Ghi bút toán
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
