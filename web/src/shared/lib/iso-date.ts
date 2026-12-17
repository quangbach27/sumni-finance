import { APP_TIME_ZONE } from './format-date';

/*
 * Plain calendar days (picker values, `yyyy-MM-dd` in the URL) are Dates at local
 * midnight, read and built from their y/m/d parts only. They carry no timezone, so
 * never format them with a zone-aware formatter, parse them with
 * `new Date('yyyy-MM-dd')` (UTC) or serialize them with `toISOString()`.
 */

const pad = (value: number) => String(value).padStart(2, '0');

/** Plain day -> "2026-12-06" */
export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "2026-12-06" -> plain day */
export const fromIsoDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** Plain day -> "06/12/2026" */
export const formatPlainDate = (date: Date) =>
  `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

const appZoneParts = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  timeZone: APP_TIME_ZONE,
});

/** An instant -> its day on the Vietnamese calendar, as a plain day. */
export const toDayInAppZone = (date: Date) => {
  const parts = Object.fromEntries(
    appZoneParts.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
};

/** Today on the Vietnamese calendar, as a plain day. */
export const todayInAppZone = () => toDayInAppZone(new Date());
