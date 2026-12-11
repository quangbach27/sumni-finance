import type { OpenLedgerPeriodSchema } from './schema';

export type OpenLedgerPeriodDefaultValues = Pick<
  OpenLedgerPeriodSchema,
  'name' | 'openDate' | 'closeDate'
>;

export const getOpenLedgerPeriodDefaultValues = (
  prevCloseDate?: Date,
): OpenLedgerPeriodDefaultValues => {
  // Next month after the previous period, or the current month if there is none.
  const ref = prevCloseDate ?? new Date();
  const offset = prevCloseDate ? 1 : 0;

  const first = new Date(ref.getFullYear(), ref.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);

  return {
    name: `Tháng ${first.getMonth() + 1}/${first.getFullYear()}`,
    openDate: first,
    closeDate: last,
  };
};
