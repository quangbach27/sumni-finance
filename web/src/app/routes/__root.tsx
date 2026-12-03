import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';

import { Toaster } from '@/shared/ui/shadcn/toast';

export const Route = createRootRoute({ component: RootLayout });

// eslint-disable-next-line react-refresh/only-export-components
function RootLayout() {
  <>
    <Outlet />
    <Toaster />
    <TanStackRouterDevtools />
  </>;
}
