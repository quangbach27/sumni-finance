import { createFileRoute, redirect } from '@tanstack/react-router';

// AuthKit exchanges the sign-in code and moves to `returnTo` before the router
// mounts, so this route is only reached when that did not happen (e.g. a stale
// or foreign code). Leave it instead of showing an empty page.
export const Route = createFileRoute('/callback')({
  beforeLoad: ({ context }) => {
    throw redirect({ to: context.auth.user ? '/ledgers' : '/', replace: true });
  },
});
