import { useMemo } from 'react';

import { cn } from 'cn';

import { toIsoDate } from '@/shared/lib/iso-date';
import { DateRangePicker } from '@/shared/ui/date-range-picker';
import { Button } from '@/shared/ui/shadcn/button';

import { ClearableControl, HIDE_TRAILING_CHEVRON, TRIGGER_IN_CONTROL } from './clearable-control';
import { CustomFilter } from './custom-filter';
import { FilterDrawer } from './filter-drawer';
import { FROM_DATE_KEY, getDateRange, getFilterChips, getString, TO_DATE_KEY } from './model';
import { SearchFilter } from './search-filter';
import { SelectFilter } from './select-filter';
import { useTableParamsActions, useTableParamsState } from './table-params-context';

/** Desktop-only controls; on mobile they live in the "Bộ lọc" sheet. */
const DESKTOP_ONLY = 'hidden md:inline-flex';

/**
 * The filter bar of the enclosing `TableParamsProvider`: its controls and options come
 * from the provider's `config`. An applied filter shows inside its own control, with ×.
 * Desktop: search, then the controls in config order, wrapping whole controls, then
 * "Xóa bộ lọc (n)" while any filter is applied.
 * Mobile: search and the "Bộ lọc" sheet button on one line.
 */
export function FilterBar() {
  const { config, activeFilters: value } = useTableParamsState();
  const { setFilters: onChange } = useTableParamsActions();

  // One per applied filter (a date range counts once), for the sheet button's badge.
  const activeCount = useMemo(() => getFilterChips(config, value).length, [config, value]);
  const range = getDateRange(value);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {config.map((filter) => {
        switch (filter.type) {
          case 'search':
            return (
              <SearchFilter
                key={filter.key}
                value={getString(value, filter.key) ?? ''}
                onChange={(text) => onChange({ [filter.key]: text })}
                placeholder={filter.placeholder}
                disabled={filter.disabled}
                className="min-w-0 flex-1 md:max-w-md md:min-w-64"
              />
            );
          case 'dateRange':
            return (
              <ClearableControl
                key="dateRange"
                active={Boolean(range)}
                clearLabel="Bỏ lọc thời gian"
                onClear={() => onChange({ [FROM_DATE_KEY]: null, [TO_DATE_KEY]: null })}
                className={DESKTOP_ONLY}
              >
                <DateRangePicker
                  value={range}
                  onChange={(next) =>
                    onChange({
                      [FROM_DATE_KEY]: toIsoDate(next.from),
                      [TO_DATE_KEY]: toIsoDate(next.to),
                    })
                  }
                  className={cn(TRIGGER_IN_CONTROL, range && HIDE_TRAILING_CHEVRON)}
                />
              </ClearableControl>
            );
          case 'select':
            return (
              <SelectFilter
                key={filter.key}
                filter={filter}
                value={getString(value, filter.key)}
                onChange={(option) => onChange({ [filter.key]: option })}
                className={DESKTOP_ONLY}
              />
            );
          case 'custom':
            return (
              <CustomFilter
                key={filter.key}
                filter={filter}
                value={getString(value, filter.key)}
                onChange={(next) => onChange({ [filter.key]: next })}
                className={DESKTOP_ONLY}
              />
            );
        }
      })}

      {activeCount > 0 && (
        <Button
          type="button"
          variant="link"
          // Mobile clears from the sheet ("Xóa tất cả").
          className={cn(DESKTOP_ONLY, 'h-10 px-1 font-semibold')}
          onClick={() => onChange(null)}
        >
          Xóa bộ lọc ({activeCount})
        </Button>
      )}

      <FilterDrawer activeCount={activeCount} />
    </div>
  );
}
