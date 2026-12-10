import { createFileRoute, Outlet } from '@tanstack/react-router';

import { AppLayout } from '@/app/layouts';

import { RouteErrorFallback } from '@/shared/ui/route-boundaries';

export const Route = createFileRoute('/_app')({
  component: AppRouteLayout,
  errorComponent: RouteErrorFallback,
});

// eslint-disable-next-line react-refresh/only-export-components
function AppRouteLayout() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
