import { APP_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createApiApp } from '../src/api-app.ts';

const app = createApiApp({
  publicUrl: 'http://app.test',
  routes: [
    new Hono()
      .get(APP_PROTOCOL_PATHS.icon, (context) => context.body('<svg/>'))
      .get('/brand/logo.svg', (context) => context.body('<svg/>'))
      .get('/api/private', (context) => context.json({ ok: true })),
  ],
  crossOriginResources: ['/brand/'],
});

const resourcePolicy = async (path: string) =>
  (await app.request(path)).headers.get('cross-origin-resource-policy');

describe('createApiApp secure headers', () => {
  it('lets other origins display public resources', async () => {
    expect(await resourcePolicy(APP_PROTOCOL_PATHS.icon)).toBe('cross-origin');
    expect(await resourcePolicy('/brand/logo.svg')).toBe('cross-origin');
  });

  it('keeps everything else same-origin', async () => {
    expect(await resourcePolicy('/api/private')).toBe('same-origin');
  });
});

describe("createApiApp and the core's calls", () => {
  const paths = [
    '/api/platform/settings/account',
    '/api/platform/settings/account/pages/main',
    APP_PROTOCOL_PATHS.usage,
    APP_PROTOCOL_PATHS.export,
    APP_PROTOCOL_PATHS.emptyTrash,
  ];
  const routes = new Hono().post('*', (context) => context.body(null, 204));
  const called = createApiApp({ publicUrl: 'http://app.test', routes: [routes] });

  it.each(paths)('asks no Origin of %s, which only a token opens', async (path) => {
    expect((await called.request(path, { method: 'POST' })).status).toBe(204);
  });
});

describe('createApiApp mutations', () => {
  const own = createApiApp({
    publicUrl: 'https://notes.example.com',
    routes: [
      new Hono()
        .get('/api/hello', (context) => context.json({ hello: true }))
        .on(['POST', 'PUT', 'PATCH', 'DELETE'], '/api/hello', (context) => context.body(null, 204))
        .post(APP_PROTOCOL_PATHS.nativeSessions, (context) => context.json({ opened: true })),
    ],
  });
  const send = (headers: Record<string, string>, method = 'POST') =>
    own.request('/api/hello', { method, headers });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'takes a %s from its own origin, whatever its content',
    async (method) => {
      const headers = { origin: 'https://notes.example.com' };
      expect((await send(headers, method)).status).toBe(204);
      expect((await send({ ...headers, 'content-type': 'application/json' }, method)).status).toBe(
        204,
      );
    },
  );

  it.each([
    'https://example.com',
    'https://drive.example.com',
    'https://notes.example.com:8443',
    'http://notes.example.com',
    'null',
  ])('refuses one from %s, the same site included', async (origin) => {
    for (const type of ['application/json', 'application/x-www-form-urlencoded']) {
      const response = await send({ origin, 'content-type': type, 'sec-fetch-site': 'same-site' });
      expect(response.status).toBe(403);
    }
  });

  it('takes one naming no origin only when the browser says it is its own', async () => {
    expect((await send({})).status).toBe(403);
    expect((await send({ origin: 'null', 'sec-fetch-site': 'same-origin' })).status).toBe(204);
  });

  it('reads for anyone', async () => {
    expect((await own.request('/api/hello')).status).toBe(200);
  });

  it('lets requests carrying a Bearer token through, without an Origin', async () => {
    expect((await send({ authorization: 'Bearer session-token' })).status).toBe(204);
    // A browser may attach Basic credentials on its own.
    expect((await send({ authorization: 'Basic dXNlcjpwYXNz' })).status).toBe(403);
  });

  it('lets native clients open a session, authenticated by the code alone', async () => {
    const response = await own.request(APP_PROTOCOL_PATHS.nativeSessions, { method: 'POST' });
    expect(response.status).toBe(200);
  });
});

describe('createApiApp embeddable pages', () => {
  const framed = createApiApp({
    publicUrl: 'http://assistant.gateway.test',
    routes: [
      new Hono()
        .get('/embed', (context) => context.html('<p>embed</p>'))
        .get('/embed/signed-in', (context) => context.html('<p>signed in</p>'))
        .get('/embedded', (context) => context.html('<p>not embeddable</p>'))
        .get('/', (context) => context.html('<p>home</p>')),
    ],
    embeddable: {
      paths: ['/embed'],
      ancestors: async () => [
        'http://gateway.test',
        'https://calendar.example.com',
        "https://evil.test 'unsafe-inline'",
      ],
    },
  });

  it('lets the apps frame the pages under its paths', async () => {
    for (const path of ['/embed', '/embed/signed-in']) {
      const response = await framed.request(path);
      expect(response.headers.get('x-frame-options')).toBeNull();
      expect(response.headers.get('content-security-policy')).toBe(
        "frame-ancestors 'self' http://gateway.test https://calendar.example.com",
      );
    }
  });

  it('keeps every other page from being framed', async () => {
    for (const path of ['/', '/embedded']) {
      const response = await framed.request(path);
      expect(response.headers.get('x-frame-options')).toBe('SAMEORIGIN');
      expect(response.headers.get('content-security-policy')).toBeNull();
    }
  });

  it('frames on its own origin only while the ancestors are unknown', async () => {
    const alone = createApiApp({
      publicUrl: 'http://app.test',
      routes: [new Hono().get('/embed', (context) => context.html('<p>embed</p>'))],
      embeddable: { paths: ['/embed'], ancestors: () => Promise.reject(new Error('down')) },
    });
    const response = await alone.request('/embed');
    expect(response.headers.get('content-security-policy')).toBe("frame-ancestors 'self'");
  });
});
