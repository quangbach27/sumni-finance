import { useSuspenseQuery } from '@tanstack/react-query';

import { ledgerQueries } from '@/entities/ledgers';

import { NextPeriodCard } from './next-period-card';
import { UnlockedPeriodCard } from './unlocked-period-card';

export function CurrentPeriod() {
  const { data: period } = useSuspenseQuery(ledgerQueries.unlock());

  return period ? <UnlockedPeriodCard period={period} /> : <NextPeriodCard />;
}
