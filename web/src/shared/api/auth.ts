import { BrowserStorage } from '../lib/browser-storage';

/**
 * Bridge between the API client and whichever auth provider the app uses.
 * The app layer registers the handlers once the provider is ready; shared code
 * never imports the provider itself.
 */
type AuthHandlers = {
  /** Resolves to the current access token, or undefined when signed out. */
  getAccessToken: () => Promise<string | undefined>;
  /** Leaves for the sign-in page, then comes back to the current one. */
  signIn: () => void;
  /** Ends the session without leaving the page. Must be safe when already signed out. */
  signOut: () => void;
};

let handlers: AuthHandlers | null = null;
let unauthorizedHandled = false;

/** Marks that a 401 sent the user to sign-in. Kept per tab, so it survives the redirect. */
const redirectMarker = new BrowserStorage<true>('auth:unauthorized-redirect');
// Read and cleared once per page load: did this load come from that redirect?
const cameFromRedirect = redirectMarker.getItem() === true;
redirectMarker.removeItem();

export function setAuthHandlers(next: AuthHandlers) {
  handlers = next;
}

export async function getAccessToken(): Promise<string | undefined> {
  return handlers?.getAccessToken();
}

/**
 * Handles a 401, at most once per page load: the first one sends the user to
 * sign-in. If the API still answers 401 after that, signing in again would loop, so
 * end the session and let the 401 reach the error page.
 */
export function notifyUnauthorized() {
  if (unauthorizedHandled || !handlers) return;
  unauthorizedHandled = true;

  if (cameFromRedirect) {
    handlers.signOut();
    return;
  }

  redirectMarker.setItem(true);
  handlers.signIn();
}
