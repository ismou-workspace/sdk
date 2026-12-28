import { describe, expect, it } from 'vitest';
import { createRoutedFetch } from '../src/routed-fetch.ts';

function recordingFetch() {
  const calls: { url: string; method: string; body: string | null }[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    calls.push({
      url: request.url,
      method: request.method,
      body: request.body ? await request.text() : null,
    });
    return new Response('ok');
  };
  return { calls, fetch };
}

describe('createRoutedFetch', () => {
  it('reaches a known public url at its internal origin, path and body unchanged', async () => {
    const { calls, fetch } = recordingFetch();
    const routed = createRoutedFetch({
      routes: () => [
        {
          publicUrl: 'https://drive.example.com',
          internalOrigin: 'http://ismou-drive:4200',
        },
      ],
      fetch,
    });
    await routed('https://drive.example.com/api/platform/entities/x?y=1', {
      method: 'POST',
      body: 'hello',
    });
    expect(calls).toEqual([
      {
        url: 'http://ismou-drive:4200/api/platform/entities/x?y=1',
        method: 'POST',
        body: 'hello',
      },
    ]);
  });

  it('fetches every other url as is', async () => {
    const { calls, fetch } = recordingFetch();
    const routed = createRoutedFetch({
      routes: () => [
        {
          publicUrl: 'https://drive.example.com',
          internalOrigin: 'http://ismou-drive:4200',
        },
      ],
      fetch,
    });
    await routed('https://drive.example.com.evil.test/a');
    await routed('https://other.example.com/');
    expect(calls.map(({ url }) => url)).toEqual([
      'https://drive.example.com.evil.test/a',
      'https://other.example.com/',
    ]);
  });
});
