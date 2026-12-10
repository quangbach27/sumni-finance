import { toTransferNote } from './to-transfer-note';

type QuickLinkInput = {
  bankBin: number;
  accountNumber: string;
  accountName: string;
  amount?: number;
  note?: string;
};

/** Public VietQR image URL, so the code can be shared without logging in. */
export function buildQuickLink({
  bankBin,
  accountNumber,
  accountName,
  amount,
  note,
}: QuickLinkInput) {
  const url = new URL(
    `https://img.vietqr.io/image/${bankBin}-${encodeURIComponent(accountNumber)}-compact2.png`,
  );

  const transferNote = toTransferNote(note ?? '');
  if (amount) url.searchParams.set('amount', String(amount));
  if (transferNote) url.searchParams.set('addInfo', transferNote);
  url.searchParams.set('accountName', accountName);

  return url.toString();
}
