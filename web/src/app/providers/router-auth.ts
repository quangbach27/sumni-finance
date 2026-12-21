import type { Auth } from '@/entities/identities';

/** The slice of the auth state that route guards read from the router context. */
export type RouterAuth = Pick<Auth, 'user' | 'signIn'>;
