const DEFAULT_RETURN_TO = '/ledgers';
const CALLBACK_PATH = '/callback';

/** The current in-app location (path + search + hash), to come back to after sign-in. */
export const currentLocation = () =>
  window.location.pathname + window.location.search + window.location.hash;

/**
 * `state.returnTo` round-trips through the sign-in redirect in plain text, so
 * only accept a same-origin path (and never the callback itself).
 */
export function safeReturnTo(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return DEFAULT_RETURN_TO;

  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname === CALLBACK_PATH) {
      return DEFAULT_RETURN_TO;
    }
    return url.pathname + url.search + url.hash;
  } catch {
    return DEFAULT_RETURN_TO;
  }
}

export { CALLBACK_PATH, DEFAULT_RETURN_TO };
