import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const CreateCategoriesLazyDialog = createLazyDialog(() =>
  import('./create-categories-dialog').then((m) => m.CreateCategoriesDialog),
);
