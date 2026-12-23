import { useMemo } from 'react';

import { AuthKitError, useAuth as useWorkOSAuth } from '@workos-inc/authkit-react';

import { mapAuthUser } from '../mapper/map-auth-user';
import type { Auth } from '../models/auth';

/** The app's auth state and actions, backed by WorkOS AuthKit. */
export function useAuth(): Auth {
  const {
    isLoading,
    user,
    organizationId,
    role,
    permissions,
    signIn,
    signOut,
    getAccessToken,
    switchToOrganization,
  } = useWorkOSAuth();

  const authUser = useMemo(() => (user ? mapAuthUser(user) : null), [user]);

  return useMemo(
    () => ({
      isLoading,
      user: authUser,
      organizationId,
      role,
      permissions,
      signIn,
      signOut: async ({ navigate = true, returnTo } = {}) => {
        try {
          if (navigate) signOut({ returnTo });
          else await signOut({ navigate: false, returnTo });
        } catch (error) {
          // Already signed out (the SDK throws NoSessionError): nothing left to end.
          if (!(error instanceof AuthKitError)) console.error(error);
          if (navigate) window.location.assign(returnTo ?? '/');
        }
      },
      getAccessToken: () => getAccessToken(),
      switchOrganization: (id) => switchToOrganization({ organizationId: id }),
    }),
    [
      isLoading,
      authUser,
      organizationId,
      role,
      permissions,
      signIn,
      signOut,
      getAccessToken,
      switchToOrganization,
    ],
  );
}
