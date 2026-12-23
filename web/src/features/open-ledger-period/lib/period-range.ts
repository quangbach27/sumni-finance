import { formatDate } from '@/shared/lib/format-date';

const DAY_MS = 24 * 60 * 60 * 1000;

export const formatPeriodRange = (openDate: Date, closeDate: Date) =>
  `${formatDate(openDate)} – ${formatDate(closeDate)}`;

/** Both ends included. Rounded because a DST change makes a day 23 or 25 hours. */
export const countPeriodDays = (openDate: Date, closeDate: Date) =>
  Math.round((closeDate.getTime() - openDate.getTime()) / DAY_MS) + 1;
