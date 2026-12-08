import { vi } from 'vitest';

/** Resolves the relative paths web clients fetch; only the pathname is matched. */
const BASE_URL = 'http://web.test';

export interface StubbedRequest {
  url: URL;
  init: RequestInit | undefined;
}

export type StubbedRoute = (request: StubbedRequest) => Response | Promise<Response>;

/** Handlers keyed by `"<METHOD> <pathname>"` (for example `GET /api/apps`), without the query. */
export type StubbedRoutes = Record<string, StubbedRoute>;

/**
 * Replaces the global `fetch` with one handler per route; any other request fails the test.
 * Restore it with `vi.unstubAllGlobals()`.
 */
export function stubFetch(routes: StubbedRoutes) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input), BASE_URL);
    const key = `${init?.method ?? 'GET'} ${url.pathname}`;
    const route = routes[key];
    if (!route) throw new Error(`Unexpected request: ${key}`);
    return route({ url, init });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
