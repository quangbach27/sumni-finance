import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '../model/api-error';

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 10_000;
const MAX_TIMEOUT_RETRIES = 1;
const MAX_RETRIES = 2;

const isAbortError = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';
/**
 * Retry only failures that can plausibly succeed on a second try:
 * - network errors and timeouts (status 0)
 * - 408 Request Timeout, 429 Too Many Requests
 * - 5xx server errors
 * Never retry aborts, other 4xx, or non-API errors (bugs).
 */
function shouldRetry(failureCount: number, error: unknown) {
  if (isAbortError(error) || !(error instanceof ApiError)) return false;

  if (error.slug === 'timeout') return failureCount < MAX_TIMEOUT_RETRIES;

  const { status } = error;
  const retryable = status === 0 || status === 408 || status === 429 || status >= 500;

  return retryable && failureCount < MAX_RETRIES;
}

/**
 * Exponential backoff with "equal jitter": half of the delay is fixed,
 * half is random. Keeps a minimum wait while still spreading retries out.
 * attempt 0: 500-1000ms, 1: 1000-2000ms, 2: 2000-4000ms ... capped at 10s
 */
const getRetryDelay = (attempt: number) => {
  const exponential = Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS);
  const half = exponential / 2;
  return half + Math.random() * half;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
      retry: shouldRetry,
      retryDelay: getRetryDelay,
    },
    mutations: {
      retry: false,
    },
  },
});
