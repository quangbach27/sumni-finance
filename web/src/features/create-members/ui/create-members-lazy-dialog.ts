import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const CreateMembersLazyDialog = createLazyDialog(() =>
  import('./create-members-dialog').then((m) => m.CreateMembersDialog),
);
