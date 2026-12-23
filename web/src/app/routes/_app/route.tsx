import { createFileRoute, Outlet } from '@tanstack/react-router';

import { AppLayout } from '@/app/layouts';

import { RouteErrorFallback } from '@/shared/ui/route-boundaries';

export const Route = createFileRoute('/_app')({
  // Every page under the app shell needs a session: send signed-out users to the
  // hosted sign-in page and bring them back here afterwards.
  beforeLoad: ({ context, location }) => {
    if (context.auth.user) return;
    void context.auth.signIn({ state: { returnTo: location.href } });
    // Hold the route (pending UI) while the browser leaves for sign-in.
    return new Promise<never>(() => {});
  },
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
