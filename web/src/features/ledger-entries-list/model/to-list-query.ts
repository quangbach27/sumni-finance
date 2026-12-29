import type { ledgerEntryQueries } from '@/entities/ledgers';

import { type ActiveFilters, getString } from '@/shared/ui/table-filters';

import type { EntriesScope } from './entries-scope';

type ListQuery = NonNullable<Parameters<typeof ledgerEntryQueries.list>[0]>;

/** Vietnam is UTC+7 all year (no DST). */
const APP_UTC_OFFSET = '+07:00';

/**
 * Table params -> list API query. Days become Vietnamese start / end-of-day instants
 * (`to_date` is inclusive). `search` has no API param yet, so it is not sent.
 * A fund-source scope fixes the fund source; a period scope may filter by one.
 */
export function toListQuery(
  scope: EntriesScope,
  {
    activeFilters,
    page,
    pageSize,
  }: { activeFilters: ActiveFilters; page: number; pageSize: number },
): ListQuery {
  const fromDate = getString(activeFilters, 'fromDate');
  const toDate = getString(activeFilters, 'toDate');

  return {
    kind: 'normal',
    ...(scope.kind === 'period'
      ? {
          ledger_period_uuid: scope.periodUuid,
          fund_source_uuid: getString(activeFilters, 'fundSourceUuid'),
        }
      : { fund_source_uuid: scope.fundSourceUuid }),
    category_uuid: getString(activeFilters, 'categoryUuid'),
    member_uuid: getString(activeFilters, 'memberUuid'),
    status: getString(activeFilters, 'status') as ListQuery['status'],
    from_date: fromDate ? `${fromDate}T00:00:00${APP_UTC_OFFSET}` : undefined,
    to_date: toDate ? `${toDate}T23:59:59.999${APP_UTC_OFFSET}` : undefined,
    page,
    page_size: pageSize,
  };
}
