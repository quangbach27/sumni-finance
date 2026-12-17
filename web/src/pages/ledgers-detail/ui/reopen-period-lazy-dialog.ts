import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const ReopenPeriodLazyDialog = createLazyDialog(() =>
  import('./reopen-period-dialog').then((m) => m.ReopenPeriodDialog),
);
