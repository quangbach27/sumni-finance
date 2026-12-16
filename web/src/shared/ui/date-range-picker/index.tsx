import { type ComponentProps, type Ref, useState } from 'react';

import { cn } from 'cn';
import { CalendarIcon, ChevronDownIcon } from 'lucide-react';
import { type DateRange as DayPickerRange, getDefaultClassNames } from 'react-day-picker';
import { vi } from 'react-day-picker/locale';

import { formatPlainDate, todayInAppZone } from '@/shared/lib/iso-date';
import { filterControlActiveClass, filterControlClass } from '@/shared/ui/filter-control';
import { Button } from '@/shared/ui/shadcn/button';
import { Calendar, CalendarDayButton } from '@/shared/ui/shadcn/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/shadcn/popover';

import {
  countDays,
  type DateRange,
  formatRange,
  formatShortRange,
  matchPreset,
  PRESET_DAYS,
  presetLabel,
  presetRange,
} from './lib';

export type { DateRange } from './lib';

type DateRangePickerProps = {
  id?: string;
  /** Id of the field's label. With `id`, the button is read as label then range. */
  labelid?: string;
  value?: DateRange;
  onChange: (range: DateRange) => void;
  onBlur?: () => void;
  disabled?: boolean;
  /** Mark the trigger as active once a range is set, as a filter control does. */
  highlightWhenSet?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

export function DateRangePicker({
  id,
  labelid,
  value,
  onChange,
  onBlur,
  disabled,
  highlightWhenSet,
  className,
  ref,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  const valuePreset = matchPreset(value, todayInAppZone());
  const valueText = value
    ? `${formatPlainDate(value.from)} – ${formatPlainDate(value.to)}`
    : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            ref={ref}
            id={id}
            type="button"
            variant="outline"
            aria-labelledby={id && labelid ? `${labelid} ${id}` : undefined}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            onBlur={onBlur}
            disabled={disabled}
            title={valueText}
            className={cn(
              filterControlClass,
              'justify-start tabular-nums',
              highlightWhenSet && value && filterControlActiveClass,
              className,
            )}
          />
        }
      >
        <CalendarIcon className="text-muted-foreground" />
        <span className="min-w-0 truncate">
          {valuePreset ? (
            presetLabel(valuePreset)
          ) : value ? (
            valueText
          ) : (
            <span className="text-muted-foreground">Chọn khoảng ngày</span>
          )}
        </span>
        <ChevronDownIcon className="text-muted-foreground ml-auto size-3.5" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-auto gap-0 p-0">
        <DateRangePanel
          value={value}
          onApply={(range) => {
            onChange(range);
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

type DateRangePanelProps = {
  value?: DateRange;
  onApply: (range: DateRange) => void;
  onCancel: () => void;
};

/**
 * Presets, calendar and the Hủy / Áp dụng footer. It edits a draft that starts from
 * `value` when the panel mounts; `value` only changes on "Áp dụng".
 */
export function DateRangePanel({ value, onApply, onCancel }: DateRangePanelProps) {
  const today = todayInAppZone();

  const [draft, setDraft] = useState<DayPickerRange | undefined>(value);
  const [month, setMonth] = useState(value?.to ?? today);

  // A single click picks a one-day range.
  const draftRange: DateRange | undefined = draft?.from
    ? { from: draft.from, to: draft.to ?? draft.from }
    : undefined;
  const activePreset = matchPreset(draftRange, today);

  const presets = [
    ...PRESET_DAYS.map((days) => {
      const range = presetRange(days, today);
      return {
        key: String(days),
        shortLabel: `${days} ngày`,
        label: presetLabel(days),
        hint: formatShortRange(range),
        active: activePreset === days,
        select: () => {
          setDraft(range);
          setMonth(range.to);
        },
      };
    }),
    {
      key: 'custom',
      shortLabel: 'Tùy chọn',
      label: 'Tùy chọn',
      hint: 'Chọn 2 ngày trên lịch',
      active: activePreset === null,
      select: () => setDraft(undefined),
    },
  ];

  return (
    <>
      <div className="flex flex-col md:flex-row">
        <div
          role="group"
          aria-label="Khoảng thời gian"
          className="flex gap-1 border-b p-2 md:w-48 md:flex-col md:border-r md:border-b-0"
        >
          {presets.map((preset) => (
            <button
              key={preset.key}
              type="button"
              aria-pressed={preset.active}
              onClick={preset.select}
              className="hover:bg-muted focus-visible:ring-ring/50 aria-pressed:bg-primary/10 aria-pressed:text-primary flex-1 rounded-md px-3 py-2 text-center text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] md:flex-none md:text-left"
            >
              <span className="md:hidden">{preset.shortLabel}</span>
              <span className="hidden md:block">{preset.label}</span>
              <span className="text-muted-foreground hidden text-xs font-normal md:block">
                {preset.hint}
              </span>
            </button>
          ))}
        </div>

        <Calendar
          mode="range"
          resetOnSelect
          locale={vi}
          weekStartsOn={1}
          showOutsideDays={false}
          selected={draft}
          onSelect={setDraft}
          month={month}
          onMonthChange={setMonth}
          endMonth={today}
          disabled={{ after: today }}
          className="mx-auto p-3 [--cell-size:--spacing(10)]"
          formatters={{
            formatCaption: (date) => `Tháng ${date.getMonth() + 1} / ${date.getFullYear()}`,
            formatWeekdayName: (date) => (date.getDay() === 0 ? 'CN' : `T${date.getDay() + 1}`),
          }}
          classNames={rangeClassNames}
          components={{ DayButton: RangeDayButton }}
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t p-3">
        <div className="tabular-nums">
          {draftRange ? (
            <>
              <div className="font-semibold">{formatRange(draftRange)}</div>
              <div className="text-muted-foreground text-xs">{countDays(draftRange)} ngày</div>
            </>
          ) : (
            <div className="text-muted-foreground">Chưa chọn ngày</div>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Hủy
          </Button>
          <Button
            type="button"
            disabled={!draftRange}
            onClick={() => draftRange && onApply(draftRange)}
          >
            Áp dụng
          </Button>
        </div>
      </div>
    </>
  );
}

const defaultClassNames = getDefaultClassNames();

// The selected days sit on a light band that runs across rows with square edges;
// only the start and end days are solid and rounded on their outer side.
const rangeClassNames = {
  day: cn(
    'group/day relative aspect-square h-full w-full p-0 text-center select-none',
    defaultClassNames.day,
  ),
  range_start: cn('rounded-l-(--cell-radius) bg-primary/10', defaultClassNames.range_start),
  range_middle: cn('rounded-none bg-primary/10', defaultClassNames.range_middle),
  range_end: cn('rounded-r-(--cell-radius) bg-primary/10', defaultClassNames.range_end),
  today: cn('font-semibold', defaultClassNames.today),
};

function RangeDayButton({
  className,
  modifiers,
  ...props
}: ComponentProps<typeof CalendarDayButton>) {
  const singleDay = modifiers.range_start && modifiers.range_end;

  return (
    <CalendarDayButton
      modifiers={modifiers}
      className={cn(
        'data-[range-middle=true]:text-primary data-[range-middle=true]:hover:bg-primary/15 data-[range-middle=true]:bg-transparent',
        'data-[range-end=true]:font-semibold data-[range-start=true]:font-semibold',
        !singleDay && 'data-[range-end=true]:rounded-l-none data-[range-start=true]:rounded-r-none',
        className,
      )}
      {...props}
    />
  );
}
