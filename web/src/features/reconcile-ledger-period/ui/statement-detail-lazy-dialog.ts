import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const StatementDetailLazyDialog = createLazyDialog(() =>
  import('./statement-detail-dialog').then((m) => m.StatementDetailDialog),
);
