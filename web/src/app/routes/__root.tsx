import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import type { RouterAuth } from '@/app/providers';

import { Toaster } from '@/shared/ui/shadcn/toast';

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
      <Toaster />
    </>
  );
}
