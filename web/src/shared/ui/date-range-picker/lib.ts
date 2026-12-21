import { formatPlainDate } from '@/shared/lib/iso-date';

export type DateRange = { from: Date; to: Date };

const DAY_MS = 24 * 60 * 60 * 1000;

export const PRESET_DAYS = [7, 30, 60] as const;

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const isSameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/** Number of days in the range, counting both ends. */
export const countDays = ({ from, to }: DateRange) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS) + 1;

/** The last `days` days, ending today. */
export const presetRange = (days: number, today: Date): DateRange => ({
  from: addDays(today, -(days - 1)),
  to: startOfDay(today),
});

/** "7 ngày gần nhất" */
export const presetLabel = (days: number) => `${days} ngày gần nhất`;

/** The preset the range equals, or `null` for a custom range. */
export const matchPreset = (range: Partial<DateRange> | undefined, today: Date) => {
  const { from, to } = range ?? {};
  if (!from || !to) return null;

  return (
    PRESET_DAYS.find((days) => {
      const preset = presetRange(days, today);
      return isSameDay(preset.from, from) && isSameDay(preset.to, to);
    }) ?? null
  );
};

const formatDayMonth = (date: Date) => formatPlainDate(date).slice(0, 5); // "03/12"

/** "08/12 – 14/12" */
export const formatShortRange = ({ from, to }: DateRange) =>
  `${formatDayMonth(from)} – ${formatDayMonth(to)}`;

/** "03/12 – 09/12/2026", or both years when they differ. */
export const formatRange = ({ from, to }: DateRange) =>
  from.getFullYear() === to.getFullYear()
    ? `${formatDayMonth(from)} – ${formatPlainDate(to)}`
    : `${formatPlainDate(from)} – ${formatPlainDate(to)}`;

/** "7 ngày gần nhất · 08/12 – 14/12" for a preset, else "03/12 – 09/12/2026". */
export const rangeLabel = (range: DateRange, today: Date) => {
  const preset = matchPreset(range, today);
  return preset ? `${presetLabel(preset)} · ${formatShortRange(range)}` : formatRange(range);
};

/** "7 ngày" for a preset, else "03/12 – 09/12". */
export const rangeShortLabel = (range: DateRange, today: Date) => {
  const preset = matchPreset(range, today);
  return preset ? `${preset} ngày` : formatShortRange(range);
};
