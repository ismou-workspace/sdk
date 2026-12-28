import { afterEach, describe, expect, it, vi } from 'vitest';
import { coreTransport } from '../../src/transport/core-transport.ts';

afterEach(() => vi.unstubAllGlobals());

describe('coreTransport', () => {
  it('asks the core for its own path where an app would ask its relay', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response());
    vi.stubGlobal('fetch', fetch);

    await coreTransport.fetch('/api/core/entities/note?search=a');
    await coreTransport.fetch('/api/core/launcher');

    expect(fetch.mock.calls.map(([path]) => path)).toEqual([
      '/api/entities/note?search=a',
      '/api/launcher',
    ]);
  });

  it('leaves the other paths, those of the core under the same prefix included', () => {
    for (const path of ['/api/core/update', '/api/artemis/conversations']) {
      expect(coreTransport.url(path)).toBe(path);
    }
  });
});
