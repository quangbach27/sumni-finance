import { createLazyDialog } from '@/shared/ui/lazy-dialog';

// Kept apart from the button: a static import of the feature would defeat the lazy chunk.
export const VietQrLazyDialog = createLazyDialog(() =>
  import('@/features/vietqr').then((m) => m.VietQrDialog),
);
