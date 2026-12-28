import { useRef, useState } from 'react';

import { cn } from 'cn';
import { CalendarIcon, ChevronRightIcon, ListFilterIcon, XIcon } from 'lucide-react';

import { todayInAppZone, toIsoDate } from '@/shared/lib/iso-date';
import { DateRangePanel } from '@/shared/ui/date-range-picker';
import { rangeLabel } from '@/shared/ui/date-range-picker/lib';
import { filterControlActiveClass, filterControlClass } from '@/shared/ui/filter-control';
import { Button } from '@/shared/ui/shadcn/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/shared/ui/shadcn/drawer';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/shadcn/toggle-group';

import { CustomFilter } from './custom-filter';
import {
  DEFAULT_DATE_RANGE_LABEL,
  FROM_DATE_KEY,
  getDateRange,
  getFilterKeys,
  getString,
  TO_DATE_KEY,
} from './model';
import { ALL_LABEL } from './select-filter';
import { useTableParamsActions, useTableParamsState } from './table-params-context';

const ALL_VALUE = '__all__';

type Draft = Record<string, string>;

type FilterDrawerProps = {
  /** Number of applied filters, for the trigger badge. */
  activeCount: number;
};

/**
 * The mobile filter sheet. It edits a draft copied from `value` on open;
 * only "Áp dụng" writes it back, so closing the sheet discards it.
 *
 * Kept cheap on phones: the sheet has a fixed height (Base UI otherwise re-measures and
 * animates `height` on every content change), and pills never change width.
 */
export function FilterDrawer({ activeCount }: FilterDrawerProps) {
  const { config, activeFilters: value } = useTableParamsState();
  const { setFilters: onChange } = useTableParamsActions();
  const filters = config.filter((filter) => filter.type !== 'search');
  const keys = filters.flatMap(getFilterKeys);
  const emptyDraft: Draft = Object.fromEntries(keys.map((key) => [key, '']));

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'list' | 'dateRange'>('list');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  // The draft to write once the close animation ends, so the page re-render
  // doesn't compete with it.
  const pendingApply = useRef<Draft | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      pendingApply.current = null;
      setDraft(Object.fromEntries(keys.map((key) => [key, getString(value, key) ?? ''])));
      setView('list');
    }
    setOpen(nextOpen);
  };

  const patchDraft = (patch: Draft) => setDraft((prev) => ({ ...prev, ...patch }));

  const apply = () => {
    pendingApply.current = draft;
    setOpen(false);
  };

  const handleOpenChangeComplete = (nextOpen: boolean) => {
    if (nextOpen || !pendingApply.current) return;
    // Empty strings remove their keys.
    onChange(pendingApply.current);
    pendingApply.current = null;
  };

  const draftRange = getDateRange(draft);

  return (
    <Drawer
      open={open}
      onOpenChange={handleOpenChange}
      onOpenChangeComplete={handleOpenChangeComplete}
    >
      <DrawerTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              filterControlClass,
              'shrink-0 rounded-full font-semibold md:hidden',
              activeCount > 0 && filterControlActiveClass,
            )}
          />
        }
      >
        <ListFilterIcon />
        Bộ lọc
        {activeCount > 0 && (
          <span className="bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full text-xs tabular-nums">
            {activeCount}
          </span>
        )}
      </DrawerTrigger>

      <DrawerContent className="[--drawer-content-height:min(85dvh,44rem)]">
        <DrawerHeader className="flex-row items-center justify-between pb-2 text-left">
          <DrawerTitle className="text-lg font-semibold">Bộ lọc</DrawerTitle>
          <DrawerClose
            render={<Button type="button" variant="ghost" size="icon" aria-label="Đóng" />}
          >
            <XIcon />
          </DrawerClose>
        </DrawerHeader>

        {view === 'dateRange' ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <DateRangePanel
              value={draftRange}
              onApply={(range) => {
                patchDraft({
                  [FROM_DATE_KEY]: toIsoDate(range.from),
                  [TO_DATE_KEY]: toIsoDate(range.to),
                });
                setView('list');
              }}
              onCancel={() => setView('list')}
            />
          </div>
        ) : (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-2 pb-4">
              {filters.map((filter) => {
                switch (filter.type) {
                  case 'dateRange':
                    return (
                      <section key="dateRange" className="flex flex-col gap-2">
                        <h3 className="text-muted-foreground font-medium">
                          {filter.label ?? DEFAULT_DATE_RANGE_LABEL}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setView('dateRange')}
                          className={cn(
                            filterControlClass,
                            'focus-visible:ring-ring/50 flex h-12 w-full touch-manipulation items-center gap-3 border text-left tabular-nums outline-none focus-visible:ring-[3px]',
                            draftRange && filterControlActiveClass,
                          )}
                        >
                          <CalendarIcon className="text-muted-foreground size-4 shrink-0" />
                          <span className="flex-1 truncate">
                            {draftRange ? (
                              rangeLabel(draftRange, todayInAppZone())
                            ) : (
                              <span className="text-muted-foreground font-normal">
                                Chọn khoảng ngày
                              </span>
                            )}
                          </span>
                          <ChevronRightIcon className="text-muted-foreground size-4 shrink-0" />
                        </button>
                      </section>
                    );
                  case 'select':
                    return (
                      <section key={filter.key} className="flex flex-col gap-2">
                        <h3 className="text-muted-foreground font-medium">{filter.label}</h3>
                        <ToggleGroup
                          aria-label={filter.label}
                          className="w-full flex-wrap"
                          value={[draft[filter.key] || ALL_VALUE]}
                          onValueChange={(next) => {
                            const picked = next[0];
                            patchDraft({
                              [filter.key]: !picked || picked === ALL_VALUE ? '' : picked,
                            });
                          }}
                        >
                          {[
                            { value: ALL_VALUE, label: filter.allLabel ?? ALL_LABEL },
                            ...filter.options,
                          ].map((option) => (
                            <ToggleGroupItem
                              key={option.value}
                              value={option.value}
                              className="border-border bg-background hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary h-10 touch-manipulation rounded-full border px-4 text-sm transition-colors duration-100 aria-pressed:font-semibold"
                            >
                              {/* The hidden bold copy reserves the pressed width, so a tap never re-wraps the row. */}
                              <span className="grid">
                                <span
                                  aria-hidden
                                  className="invisible col-start-1 row-start-1 font-semibold"
                                >
                                  {option.label}
                                </span>
                                <span className="col-start-1 row-start-1">{option.label}</span>
                              </span>
                            </ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                      </section>
                    );
                  case 'custom':
                    return (
                      <section key={filter.key} className="flex flex-col gap-2">
                        <h3 className="text-muted-foreground font-medium">{filter.label}</h3>
                        <CustomFilter
                          filter={filter}
                          value={draft[filter.key]}
                          onChange={(next) => patchDraft({ [filter.key]: next })}
                          className="flex h-12 w-full"
                        />
                      </section>
                    );
                }
              })}
            </div>

            <DrawerFooter className="flex-row border-t pt-4">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-11 px-4"
                onClick={() => setDraft(emptyDraft)}
              >
                Xóa tất cả
              </Button>
              <Button type="button" size="lg" className="h-11 flex-1" onClick={apply}>
                Áp dụng
              </Button>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
