import type { FundSource } from '@/entities/fund-sources';

import { maskExceptLast } from '@/shared/lib/mask-value';

/** "•• 7316", or an empty string when there is no account number. */
export const getMaskedAccount = ({ details }: FundSource) =>
  maskExceptLast(details.accountNumber, { maskChar: '•', maskLength: 2 });

/** "TCB •• 7316" for a bank account, otherwise just the name. */
export function getSaveTargetLabel(fundSource: FundSource) {
  const account = getMaskedAccount(fundSource);
  if (fundSource.type !== 'bank' || !account) return fundSource.name;

  return `${fundSource.details.bankShortName ?? fundSource.name} ${account}`;
}
