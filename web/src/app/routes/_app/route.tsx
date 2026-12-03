import { createFileRoute, Outlet } from '@tanstack/react-router';

import { AppLayout } from '@/shared/ui/layout';

export const Route = createFileRoute('/_app')({
  component: AppRouteLayout,
});

// eslint-disable-next-line react-refresh/only-export-components
function AppRouteLayout() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
