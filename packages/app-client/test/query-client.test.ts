import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/http/fetch-json.ts';
import { createQueryClient } from '../src/http/query-client.ts';

describe('createQueryClient', () => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry;
  const shouldRetry = typeof retry === 'function' ? retry : () => false;

  it('never retries client errors', () => {
    expect(shouldRetry(0, new ApiError(404, 'Not found.'))).toBe(false);
  });

  it('retries server and network errors a bounded number of times', () => {
    expect(shouldRetry(0, new ApiError(503, 'Unavailable.'))).toBe(true);
    expect(shouldRetry(0, new TypeError('Failed to fetch'))).toBe(true);
    expect(shouldRetry(2, new TypeError('Failed to fetch'))).toBe(false);
  });
});
