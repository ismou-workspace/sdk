import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './fetch-json.ts';

const MAX_QUERY_RETRIES = 2;
const STALE_TIME_MS = 30_000;

/** Client errors (4xx) won't succeed on retry; network and server errors might. */
function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError && error.status < 500) return false;
  return failureCount < MAX_QUERY_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
