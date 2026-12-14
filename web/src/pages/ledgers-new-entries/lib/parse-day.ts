const pad = (value: number) => String(value).padStart(2, '0');

export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const fromIsoDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** "2026-12-06" -> "6/12" */
export const formatIsoDay = (value: string | null) => {
  if (!value) return '';
  const date = fromIsoDate(value);
  return `${date.getDate()}/${date.getMonth() + 1}`;
};

/**
 * Parses "6" or "6/12" into the matching day (`yyyy-MM-dd`) inside the period.
 * Returns `null` when the input matches no day of the period.
 */
export function parseDayInPeriod(input: string, openDate: Date, closeDate: Date): string | null {
  const match = input.trim().match(/^(\d{1,2})(?:\s*[/.-]\s*(\d{1,2}))?/);
  if (!match) return null;

  const day = Number(match[1]);
  const month = match[2] ? Number(match[2]) : undefined;

  const cursor = new Date(openDate.getFullYear(), openDate.getMonth(), openDate.getDate());
  const last = new Date(closeDate.getFullYear(), closeDate.getMonth(), closeDate.getDate());

  for (; cursor <= last; cursor.setDate(cursor.getDate() + 1)) {
    if (cursor.getDate() === day && (month === undefined || cursor.getMonth() + 1 === month)) {
      return toIsoDate(cursor);
    }
  }

  return null;
}
