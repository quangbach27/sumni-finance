import type { LedgerPeriodStatus } from '@/entities/ledgers';

export const periodStatusLabels: Record<LedgerPeriodStatus, string> = {
  opened: 'đang mở',
  closed: 'đã đóng',
  reconciled: 'đã đối soát',
};
