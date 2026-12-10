import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const CreateFundSourceLazyDialog = createLazyDialog(() =>
  import('./create-fund-source-dialog').then((m) => m.CreateFundSourceDialog),
);
