import type { FundSource } from '../models/fund-source';

/** A VietQR code needs a bank account with a known BIN and account number. */
export const canCreateVietQr = ({ type, details }: FundSource) =>
  type === 'bank' && !!details.bankBin && !!details.accountNumber;
