import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubFetch } from '../../src/testing/index.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('stubFetch', () => {
  it('answers by method and pathname, ignoring the query', async () => {
    stubFetch({ 'GET /api/apps': ({ url }) => Response.json({ search: url.search }) });

    const response = await fetch('/api/apps?page=2');

    expect(await response.json()).toEqual({ search: '?page=2' });
  });

  it('fails any request without a route', async () => {
    stubFetch({ 'GET /api/apps': () => Response.json({}) });

    await expect(fetch('/api/apps', { method: 'POST' })).rejects.toThrow(
      'Unexpected request: POST /api/apps',
    );
  });
});
