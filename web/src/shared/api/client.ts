import createClient from 'openapi-fetch';
import type { Middleware } from 'openapi-fetch/dist/index.js';

import { env } from '../config/env';
import { ApiError, type ApiErrorBody } from '../model/api-error';

import { getAccessToken, notifyUnauthorized } from './auth';
import type { paths } from './generated';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Native fetch plus a default timeout. The caller's own signal (e.g. from
 * TanStack Query) is combined with the timeout, so cancellation still works.
 */

const fetchWithTimeout =
  (ms: number): typeof fetch =>
  (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init);
    return fetch(
      new Request(request, {
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(ms)]),
      }),
    );
  };

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

function isTimeoutError(error: unknown) {
  return error instanceof DOMException && error.name === 'TimeoutError';
}

const middleware: Middleware = {
  onRequest: async function ({ request }) {
    const token = await getAccessToken();
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  },

  onResponse: async function ({ response }) {
    if (response.ok) return;
    if (response.status === 401) notifyUnauthorized();
    // Got a response, but the body may not match our error shape
    // (e.g. a proxy 502 with an HTML body).
    const body: Partial<ApiErrorBody> = await response
      .clone()
      .json()
      .then((json: unknown) =>
        json && typeof json === 'object' ? (json as Partial<ApiErrorBody>) : {},
      )
      .catch(() => ({}));

    throw new ApiError(body.message || response.statusText || 'Request failed', {
      slug: body.slug ?? 'unknown-error',
      status: response.status,
      details: body.details,
    });
  },

  onError: function ({ error }) {
    // Returning undefined rethrows the original error. Let cancellations
    // through untouched so AbortController and TanStack Query still work.
    if (isAbortError(error)) return;
    if (error instanceof ApiError) return error;

    // No HTTP response: network down, CORS, DNS, timeout
    const timedOut = isTimeoutError(error);

    return new ApiError(
      timedOut
        ? 'Request timed out'
        : error instanceof Error && error.message
          ? error.message
          : 'Network error',
      {
        slug: timedOut ? 'timeout' : 'network-error',
        status: 0,
      },
    );
  },
};

export const client = createClient<paths>({
  baseUrl: env.VITE_API_BASE_URL,
  fetch: fetchWithTimeout(REQUEST_TIMEOUT_MS),
});

client.use(middleware);

/**
 * For plain calls (e.g. inside a queryFn). The middleware throws on every
 * non-2xx response, so `data` is always present on success; this just narrows
 * the type. 204 responses return `undefined`.
 */
export async function unwrap<T>(promise: Promise<{ data?: T }>): Promise<T> {
  const { data } = await promise;
  return data as T;
}
