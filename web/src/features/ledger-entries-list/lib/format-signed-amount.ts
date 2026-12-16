import type { LedgerEntryDirection } from '@/entities/ledgers';

import { formatNumber } from '@/shared/lib/format-money';

/** "+2.088.619" for an inflow, "−2.088.619" for an outflow. */
export const formatSignedAmount = (amount: number, direction: LedgerEntryDirection) =>
  `${direction === 'inflow' ? '+' : '−'}${formatNumber(amount)}`;
