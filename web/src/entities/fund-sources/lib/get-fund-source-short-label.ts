import { maskExceptLast } from '@/shared/lib/mask-value';

import type { FundSource } from '../models/fund-source';

/** "TCB · 7316" for a bank account, otherwise just the name. */
export function getFundSourceShortLabel({ type, name, details }: FundSource) {
  const lastDigits = maskExceptLast(details.accountNumber, { maskLength: 0, separator: '' });
  if (type !== 'bank' || !lastDigits) return name;

  return `${details.bankShortName ?? name} · ${lastDigits}`;
}
