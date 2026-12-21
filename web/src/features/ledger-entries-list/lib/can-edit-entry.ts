import type { LedgerEntry } from '@/entities/ledgers';

/** Same rules as the backend: a posted, normal entry in an opened period. */
export const canEditEntry = ({ status, kind, ledgerPeriod }: LedgerEntry) =>
  status === 'posted' && kind === 'normal' && ledgerPeriod.status === 'opened';
