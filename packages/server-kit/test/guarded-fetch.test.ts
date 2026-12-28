import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo, LookupFunction } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createGuardedFetch } from '../src/guarded-fetch.ts';

/** Every name resolves to this machine, where the server of the tests listens. */
const toHere: LookupFunction = (_hostname, _options, callback) =>
  (callback as unknown as (error: null, addresses: object[]) => void)(null, [
    { address: '127.0.0.1', family: 4 },
  ]);

let port = 0;
const seen: { method: string; path: string; body: string; headers: IncomingMessage['headers'] }[] =
  [];

async function handle(request: IncomingMessage, response: ServerResponse) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  const path = request.url ?? '';
  seen.push({
    method: request.method ?? '',
    path,
    body: Buffer.concat(chunks).toString(),
    headers: request.headers,
  });
  if (path === '/redirect') {
    response.writeHead(302, { location: 'http://127.0.0.1/secret' }).end();
  } else if (path === '/large') {
    response.writeHead(200, { 'content-length': '2000' }).end('x'.repeat(2000));
  } else if (path === '/chunked') {
    response.writeHead(200);
    response.write('x'.repeat(1000));
    response.end('x'.repeat(1000));
  } else {
    response.writeHead(207, { 'x-answer': 'yes' }).end('hello');
  }
}

const server = createServer((request, response) => void handle(request, response));

beforeAll(async () => {
  await new Promise<void>((listening) => server.listen(0, '127.0.0.1', listening));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => new Promise<void>((closed) => server.close(() => closed())));

const home = createGuardedFetch({ allowedHosts: () => new Set(['home.test']), lookup: toHere });
const address = (path: string, host = 'home.test') => `http://${host}:${port}${path}`;

const reasonOf = (pending: Promise<unknown>) =>
  pending.then(
    () => 'answered',
    (error: { reason?: string; message: string }) => error.reason ?? error.message,
  );

describe('a guarded fetch', () => {
  it('refuses http, credentials in an address and private addresses, without connecting', async () => {
    const fetch = createGuardedFetch({ lookup: toHere });
    const before = seen.length;

    expect(await reasonOf(fetch('http://example.test/'))).toBe('protocol');
    expect(await reasonOf(fetch('file:///etc/passwd'))).toBe('protocol');
    expect(await reasonOf(fetch('https://ada:secret@example.test/'))).toBe('credentials');
    for (const host of ['127.0.0.1', '10.0.0.8', '192.168.1.1', '169.254.169.254', '[::1]', '0']) {
      expect(await reasonOf(fetch(`https://${host}/`))).toBe('address');
    }
    expect(await reasonOf(fetch('https://[::ffff:127.0.0.1]/'))).toBe('address');
    expect(seen.length).toBe(before);
  });

  it('refuses a name that resolves to a private address', async () => {
    const fetch = createGuardedFetch({ lookup: toHere });

    expect(await reasonOf(fetch(`https://sneaky.test:${port}/`))).toBe('address');
    expect(await reasonOf(fetch('https://localhost/'))).toBe('address');
  });

  it('reaches an allowed host, by any method, and drops it once no longer allowed', async () => {
    const allowed = new Set(['home.test']);
    const fetch = createGuardedFetch({ allowedHosts: () => allowed, lookup: toHere });

    const response = await fetch(address('/dav'), {
      method: 'PROPFIND',
      headers: { depth: '1' },
      body: '<propfind/>',
    });

    expect(response.status).toBe(207);
    expect(response.url).toBe(address('/dav'));
    expect(response.headers.get('x-answer')).toBe('yes');
    expect(await response.text()).toBe('hello');
    expect(seen.at(-1)).toMatchObject({
      method: 'PROPFIND',
      body: '<propfind/>',
      headers: { depth: '1', 'content-length': '11' },
    });
    allowed.clear();
    expect(await reasonOf(fetch(address('/dav')))).toBe('protocol');
    expect(await reasonOf(fetch(`https://home.test:${port}/dav`))).toBe('address');
  });

  it('never follows a redirect', async () => {
    const response = await home(address('/redirect'), { redirect: 'follow' });

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('http://127.0.0.1/secret');
    expect(seen.at(-1)?.path).toBe('/redirect');
  });

  it('refuses an answer past its limit, told or not', async () => {
    const fetch = createGuardedFetch({
      allowedHosts: () => new Set(['home.test']),
      lookup: toHere,
      maxResponseBytes: 1500,
    });

    expect(await reasonOf(fetch(address('/large')))).toBe('too-large');
    const chunked = await fetch(address('/chunked'));
    expect(await reasonOf(chunked.text())).toMatch(/too.large/);
  });

  it('streams a body both ways', async () => {
    const fetch = createGuardedFetch({
      allowedHosts: () => new Set(['home.test']),
      lookup: toHere,
      maxResponseBytes: Number.POSITIVE_INFINITY,
    });
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('part one, '));
        controller.enqueue(new TextEncoder().encode('part two'));
        controller.close();
      },
    });

    const response = await fetch(address('/upload'), { method: 'PUT', body });
    const received = await new Response(response.body).text();

    expect(seen.at(-1)?.body).toBe('part one, part two');
    expect(received).toBe('hello');
  });

  it('gives up after its time', async () => {
    const slow = createServer(() => undefined);
    await new Promise<void>((listening) => slow.listen(0, '127.0.0.1', listening));
    const fetch = createGuardedFetch({
      allowedHosts: () => new Set(['home.test']),
      lookup: toHere,
      timeoutMs: 100,
    });

    const pending = fetch(`http://home.test:${(slow.address() as AddressInfo).port}/`);

    await expect(pending).rejects.toThrow();
    slow.closeAllConnections();
    slow.close();
  });
});
