import { AuthKitProvider } from '@workos-inc/authkit-react';

import { env } from '@/shared/config/env';

import { CALLBACK_PATH, currentLocation, safeReturnTo } from './return-to';

// Stable across renders: AuthKitProvider recreates its client when this changes.
const redirectUri = window.location.origin + CALLBACK_PATH;

/**
 * Runs once the sign-in code has been exchanged, before the router mounts.
 * AuthKit strips `code`/`state` from the current URL right after this, so
 * replacing the URL here is enough for the router to start on `returnTo`.
 */
function restoreReturnTo({ state }: { state?: { returnTo?: unknown } | null }) {
  window.history.replaceState(null, '', safeReturnTo(state?.returnTo));
}

type AuthProviderProps = {
  children: React.ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  return (
    <AuthKitProvider
      clientId={env.VITE_AUTH_CLIENT_ID}
      apiHostname={env.VITE_AUTH_API_HOSTNAME}
      redirectUri={redirectUri}
      onRedirectCallback={restoreReturnTo}
      onRefreshFailure={({ signIn }) => {
        void signIn({ state: { returnTo: currentLocation() } });
      }}
    >
      {children}
    </AuthKitProvider>
  );
}
