import { useSuspenseQuery } from '@tanstack/react-query';

import { ledgerQueries } from '@/entities/ledgers';

import { getOpenLedgerPeriodDefaultValues } from './default-values';

/** What to open next, based on the latest reconciled period. */
export function useOpenLedgerPeriodDefaultValues() {
  const { data } = useSuspenseQuery(ledgerQueries.previous());
  const previousPeriod = data.items.at(0);

  return {
    previousPeriod,
    defaultValues: getOpenLedgerPeriodDefaultValues(previousPeriod?.closeDate),
  };
}
