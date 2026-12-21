import { maskExceptLast } from '@/shared/lib/mask-value';

import type { FundSource } from '../models/fund-source';

/** "Owner · ••7316", or just the owner when there is no account number. */
export function getFundSourceOwnerLine({ details }: FundSource) {
  const maskedAccount = maskExceptLast(details.accountNumber, {
    maskChar: '•',
    maskLength: 2,
    separator: '',
  });

  return [details.ownerName, maskedAccount].filter(Boolean).join(' · ');
}
