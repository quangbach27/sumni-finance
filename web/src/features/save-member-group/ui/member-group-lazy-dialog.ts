import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const MemberGroupLazyDialog = createLazyDialog(() =>
  import('./member-group-dialog').then((m) => m.MemberGroupDialog),
);
