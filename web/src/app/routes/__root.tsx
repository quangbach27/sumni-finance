import { lazy, Suspense } from 'react';

import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import { ErrorBoundary } from 'react-error-boundary';

import type { RouterAuth } from '@/app/providers';

// Toasts only appear after a user action, so their code (Base UI toast, floating-ui,
// swipe-dismiss) loads after the first render instead of in the main chunk.
// eslint-disable-next-line react-refresh/only-export-components
const Toaster = lazy(() =>
  import('@/shared/ui/shadcn/toast').then((m) => ({ default: m.Toaster })),
);

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  auth: RouterAuth;
}>()({
  component: RootLayout,
});

// eslint-disable-next-line react-refresh/only-export-components
function RootLayout() {
  return (
    <>
      <Outlet />
      {/* A failed chunk load means no toasts, never a broken page. */}
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <Toaster />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
