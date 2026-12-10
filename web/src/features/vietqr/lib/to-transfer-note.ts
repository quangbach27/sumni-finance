/** Banks only reliably accept plain ASCII in the transfer note. */
export const toTransferNote = (note: string) =>
  note
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^\x20-\x7e]/g, '')
    .trim();
