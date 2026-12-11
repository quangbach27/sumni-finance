import { useSuspenseQuery } from '@tanstack/react-query';

import { ledgerQueries } from '@/entities/ledgers';

import { getOpenLedgerPeriodDefaultValues } from './default-values';

/** What to open next, based on the latest reconciled period. */
export function useOpenLedgerPeriodDefaultValues() {
  // The list is sorted by open date, newest first.
  const { data } = useSuspenseQuery(ledgerQueries.list({ status: 'reconciled', page_size: 1 }));
  const previousPeriod = data.items.at(0);

  return {
    previousPeriod,
    defaultValues: getOpenLedgerPeriodDefaultValues(previousPeriod?.closeDate),
  };
}
