import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const OpenLedgerPeriodLazyDialog = createLazyDialog(() =>
  import('./open-ledger-period-dialog').then((m) => m.OpenLedgerPeriodDialog),
);
