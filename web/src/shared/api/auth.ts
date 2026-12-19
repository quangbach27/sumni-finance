/**
 * Bridge between the API client and whichever auth provider the app uses.
 * The app layer registers the handlers once the provider is ready; shared code
 * never imports the provider itself.
 */
type AuthHandlers = {
  /** Resolves to the current access token, or undefined when signed out. */
  getAccessToken: () => Promise<string | undefined>;
  /** Called when the API answers 401 (missing, expired or rejected token). */
  onUnauthorized: () => void;
};

let handlers: AuthHandlers | null = null;
let unauthorizedHandled = false;

export function setAuthHandlers(next: AuthHandlers) {
  handlers = next;
}

export async function getAccessToken(): Promise<string | undefined> {
  return handlers?.getAccessToken();
}

/**
 * Fires the unauthorized handler at most once per page load. A token the backend
 * keeps rejecting (e.g. a user without an organization) would otherwise send the
 * user back to sign-in in a loop.
 */
export function notifyUnauthorized() {
  if (unauthorizedHandled || !handlers) return;
  unauthorizedHandled = true;
  handlers.onUnauthorized();
}
