import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';

import { queryClient } from '@/shared/api/query-client';
import { RouteErrorFallback } from '@/shared/ui/route-boundaries/route-error-fallback';
import { RouteNotFound } from '@/shared/ui/route-boundaries/route-not-found';
import { RoutePending } from '@/shared/ui/route-boundaries/route-pending';

import { routeTree } from './routeTree.gen';

import './styles/index.css';

const router = createRouter({
  routeTree,
  context: { queryClient },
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
