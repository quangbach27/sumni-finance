import { createRouter, RouterProvider } from '@tanstack/react-router';

import { useAuth } from '@/entities/identities';

import { setAuthHandlers } from '@/shared/api';
import { queryClient } from '@/shared/api/query-client';
import { RouteErrorFallback, RouteNotFound, RoutePending } from '@/shared/ui/route-boundaries';

import { routeTree } from '../routeTree.gen';

import { currentLocation } from './return-to';

const router = createRouter({
  routeTree,
  // `auth` is provided by <AppRouter /> once AuthKit has loaded.
  context: { queryClient, auth: undefined! },
  defaultPreloadStaleTime: 0,
  defaultErrorComponent: RouteErrorFallback,
  defaultPendingComponent: RoutePending,
  defaultNotFoundComponent: RouteNotFound,
  defaultPendingMs: 200,
  defaultPendingMinMs: 300,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    crumb?: string;
    /** Ancestor crumbs for flat (`_`) routes that are not nested under their parent. `to` may contain params, filled from the match. */
    parentCrumbs?: { label: string; to: string }[];
  }
}

/**
 * Waits for AuthKit to restore the session (or finish a sign-in callback), wires
 * the access token into the API client, then renders the router with `auth` in
 * its context for route guards.
 */
export function AppRouter() {
  const { isLoading, user, signIn, signOut, getAccessToken } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-svh">
        <RoutePending />
      </div>
    );
  }

  // Registered during render, not in an effect: the router starts loading routes
  // (and their queries) in its own mount effect, which runs before ours would.
  // Idempotent, so re-running it on every render is harmless.
  setAuthHandlers({
    // Signed out, or the session can no longer be refreshed: send no token and let
    // the API's 401 trigger sign-in.
    getAccessToken: () => getAccessToken().catch(() => undefined),
    signIn: () => void signIn({ state: { returnTo: currentLocation() } }),
    signOut: () => void signOut({ navigate: false }),
  });

  return <RouterProvider router={router} context={{ auth: { user, signIn } }} />;
}
