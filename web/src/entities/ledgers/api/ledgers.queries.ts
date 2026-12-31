import { queryOptions } from '@tanstack/react-query';

import { getPeriod } from './get-period';
import { getPeriods, type GetPeriodsQuery } from './get-periods';
import { getUnlockPeriod } from './get-unlock-period';

const PATH_PREFIX = '/api/v1/ledger-periods' as const;
const PREVIOUS_PERIOD_COUNT = 5;

export const queries = {
  all: () => [PATH_PREFIX] as const,

  lists: () => [...queries.all(), 'list'] as const,
  list: (query?: GetPeriodsQuery) =>
    queryOptions({
      queryKey: [...queries.lists(), query] as const,
      queryFn: ({ signal }) => getPeriods(query, signal),
    }),

  /** The latest reconciled periods, newest first. */
  previous: () => queries.list({ status: 'reconciled', page_size: PREVIOUS_PERIOD_COUNT }),

  unlocks: () => [...queries.all(), 'unlock'] as const,
  unlock: () =>
    queryOptions({
      queryKey: queries.unlocks(),
      queryFn: ({ signal }) => getUnlockPeriod(signal),
    }),

  details: () => [...queries.all(), 'details'] as const,
  detail: (ledgerPeriodUuid: string) =>
    queryOptions({
      queryKey: [...queries.details(), ledgerPeriodUuid] as const,
      queryFn: ({ signal }) => getPeriod(ledgerPeriodUuid, signal),
    }),
};
