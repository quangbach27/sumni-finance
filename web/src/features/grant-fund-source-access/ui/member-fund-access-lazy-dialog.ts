import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the dialog: a static import of that file would defeat the lazy chunk.
export const MemberFundAccessLazyDialog = createLazyDialog(() =>
  import('./member-fund-access-dialog').then((m) => m.MemberFundAccessDialog),
);
