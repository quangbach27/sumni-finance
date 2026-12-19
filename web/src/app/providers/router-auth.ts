import type { useAuth } from '@workos-inc/authkit-react';

type Auth = ReturnType<typeof useAuth>;

/** The slice of the auth state that route guards read from the router context. */
export type RouterAuth = Pick<Auth, 'user' | 'signIn'>;
