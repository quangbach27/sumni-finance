import { useRef, useState } from 'react';

import { Download, Info, Link, Lock, X } from 'lucide-react';

import type { FundSource } from '@/entities/fund-sources';

import { formatVnd } from '@/shared/lib/format-money';
import { useIsMobile } from '@/shared/lib/hooks/use-mobile';
import type { DialogControlProps } from '@/shared/ui/lazy-dialog';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/shadcn/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/shared/ui/shadcn/drawer';
import { toast } from '@/shared/ui/shadcn/toast';

import { buildQuickLink } from '../lib/build-quick-link';
import { buildVietQrPayload } from '../lib/build-vietqr-payload';
import { downloadQrImage } from '../lib/download-qr-image';
import { vietQrSchema } from '../model/schema';

import { AccountCard } from './account-card';
import { AmountField } from './amount-field';
import { NoteField } from './note-field';
import { QrPreview } from './qr-preview';

export type FieldConfig<T> =
  /** Fixed by the caller: shown read-only, so a value is required. */
  | { locked: true; value: T; hint?: string }
  /** Editable: `value` is only the initial one. */
  | { locked?: false; value?: T; hint?: string };

export type VietQrDialogProps = DialogControlProps & {
  /** A bank fund source. */
  account: FundSource;
  amount?: FieldConfig<number>;
  note?: FieldConfig<string>;
  title?: string;
  description?: string;
  /** Shown above the account, e.g. what is being paid. */
  summary?: React.ReactNode;
};

const copyText = async (text: string, successTitle: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.add({ title: successTitle, type: 'success' });
  } catch {
    toast.add({ title: 'Không thể sao chép, vui lòng thử lại', type: 'error' });
  }
};

const getLockedMessage = (amountLocked?: boolean, noteLocked?: boolean) => {
  if (amountLocked && noteLocked) return 'Số tiền và nội dung đã được cố định';
  if (amountLocked) return 'Số tiền đã được cố định';
  if (noteLocked) return 'Nội dung đã được cố định';
  return undefined;
};

export function VietQrDialog({
  open,
  onOpenChange,
  account,
  amount: amountConfig,
  note: noteConfig,
  title = 'Tạo mã VietQR',
  description = 'Quét mã để chuyển tiền vào tài khoản này.',
  summary,
}: VietQrDialogProps) {
  const isMobile = useIsMobile();
  const qrRef = useRef<SVGSVGElement>(null);
  const [amountInput, setAmountInput] = useState(amountConfig?.value);
  const [noteInput, setNoteInput] = useState(noteConfig?.value ?? '');

  // A locked field always follows the caller, never local state.
  const amount = amountConfig?.locked ? amountConfig.value : amountInput;
  const note = noteConfig?.locked ? noteConfig.value : noteInput;

  const issues = vietQrSchema.safeParse({ amount, note }).error?.issues ?? [];
  const amountError = issues.find((issue) => issue.path[0] === 'amount')?.message;
  const noteError = issues.find((issue) => issue.path[0] === 'note')?.message;
  const isInvalid = issues.length > 0;

  const { ownerName, bankCode, bankShortName } = account.details;
  const bankBin = account.details.bankBin!;
  const accountNumber = account.details.accountNumber!;

  const lockedMessage = getLockedMessage(amountConfig?.locked, noteConfig?.locked);

  const handleDownloadQRImage = async () => {
    if (!qrRef.current) return;
    try {
      await downloadQrImage({
        svg: qrRef.current,
        fileName: `vietqr-${bankCode}-${accountNumber}.png`,
        lines: [
          { text: ownerName.toUpperCase(), size: 32, weight: 600 },
          { text: `Ngân hàng ${bankShortName} · ${accountNumber}`, size: 28 },
          ...(amount ? [{ text: formatVnd(amount), size: 48, weight: 700 }] : []),
          ...(note ? [{ text: note, size: 28 }] : []),
        ],
      });
    } catch (error) {
      console.error('[VietQrDialog]', error);
      toast.add({ title: 'Không thể tải ảnh, vui lòng thử lại', type: 'error' });
    }
  };

  const copyLink = () =>
    copyText(
      buildQuickLink({ bankBin, accountNumber, accountName: ownerName, amount, note }),
      'Đã sao chép liên kết',
    );

  const preview = (
    <QrPreview
      ref={qrRef}
      // No code for invalid input, so a wrong one can't be scanned or shared.
      payload={isInvalid ? undefined : buildVietQrPayload({ bankBin, accountNumber, amount, note })}
      ownerName={ownerName}
      bankShortName={bankShortName}
      accountNumber={accountNumber}
      amount={amount}
      note={note}
    />
  );

  const fields = (
    <>
      <AmountField
        value={amount}
        onChange={setAmountInput}
        locked={amountConfig?.locked}
        hint={amountConfig?.hint}
        error={amountError}
      />
      <NoteField
        value={note ?? ''}
        onChange={setNoteInput}
        locked={noteConfig?.locked}
        hint={noteConfig?.hint}
        error={noteError}
      />
    </>
  );

  const copyLinkButton = (
    <Button variant="outline" size="lg" onClick={copyLink} disabled={isInvalid}>
      <Link />
      Sao chép liên kết
    </Button>
  );

  const downloadButton = (
    <Button size="lg" onClick={handleDownloadQRImage} disabled={isInvalid}>
      <Download />
      Tải ảnh QR
    </Button>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="mx-auto max-w-md">
          <DrawerHeader className="flex-row items-center justify-between border-b px-4 pt-1 pb-3">
            <DrawerTitle className="font-semibold">{title}</DrawerTitle>
            <DrawerDescription className="sr-only">{description}</DrawerDescription>
            <DrawerClose render={<Button variant="ghost" size="icon" aria-label="Đóng" />}>
              <X />
            </DrawerClose>
          </DrawerHeader>

          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-4">
            {summary}
            {preview}
            {fields}
          </div>

          <DrawerFooter className="border-t pt-4">
            {downloadButton}
            {copyLinkButton}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-foreground text-xl font-semibold">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="-m-1 grid max-h-[70vh] grid-cols-2 items-start gap-6 overflow-y-auto p-1">
          <div className="flex flex-col gap-4">
            {summary}
            <AccountCard
              ownerName={ownerName}
              bankCode={bankCode}
              bankShortName={bankShortName}
              accountNumber={accountNumber}
              onCopy={() => copyText(accountNumber, 'Đã sao chép số tài khoản')}
            />
            {fields}
            {!lockedMessage && (
              <p className="text-muted-foreground flex gap-2">
                <Info className="mt-0.5 size-4 shrink-0" />
                Mã gồm ngân hàng, số tài khoản, số tiền và nội dung.
              </p>
            )}
          </div>
          {preview}
        </div>

        <DialogFooter className="sm:items-center">
          <span className="text-muted-foreground mr-auto flex items-center gap-2">
            {lockedMessage ? (
              <Lock className="size-4" />
            ) : (
              <span className="bg-primary size-2 rounded-full" />
            )}
            {lockedMessage ?? 'Mã tự cập nhật khi bạn nhập'}
          </span>
          {copyLinkButton}
          {downloadButton}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
