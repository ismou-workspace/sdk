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

describe('createApiApp under a base path', () => {
  const based = createApiApp({
    publicUrl: 'http://gateway.test/apps/notes',
    routes: [
      new Hono()
        .get('/api/hello', (context) => context.json({ hello: true }))
        .post('/api/hello', (context) => context.json({ posted: true }))
        .post(APP_PROTOCOL_PATHS.nativeSessions, (context) => context.json({ opened: true })),
    ],
  });

  it('serves its routes under the base path only', async () => {
    expect((await based.request('/apps/notes/api/hello')).status).toBe(200);
    expect((await based.request('/api/hello')).status).toBe(404);
  });

  it('redirects the bare base path to its trailing slash', async () => {
    const response = await based.request('/apps/notes');
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/apps/notes/');
  });

  it('protects mutations from other origins, its own origin allowed', async () => {
    const post = (origin: string) =>
      based.request('http://gateway.test/apps/notes/api/hello', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/x-www-form-urlencoded' },
        body: 'a=1',
      });
    expect((await post('http://evil.test')).status).toBe(403);
    expect((await post('http://gateway.test')).status).toBe(200);
  });

  it('lets requests carrying a Bearer token through, without an Origin', async () => {
    const post = (authorization?: string) =>
      based.request('http://gateway.test/apps/notes/api/hello', {
        method: 'POST',
        headers: {
          'content-type': 'multipart/form-data; boundary=x',
          ...(authorization && { authorization }),
        },
        body: '--x--',
      });
    expect((await post('Bearer session-token')).status).toBe(200);
    expect((await post()).status).toBe(403);
    // A browser may attach Basic credentials on its own.
    expect((await post('Basic dXNlcjpwYXNz')).status).toBe(403);
  });

  it('lets native clients open a session, authenticated by the code alone, without an Origin', async () => {
    const response = await based.request(
      `http://gateway.test/apps/notes${APP_PROTOCOL_PATHS.nativeSessions}`,
      { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' },
    );
    expect(response.status).toBe(200);
  });
});

describe('createApiApp embeddable pages', () => {
  const framed = createApiApp({
    publicUrl: 'http://gateway.test/apps/assistant',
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
    for (const path of ['/apps/assistant/embed', '/apps/assistant/embed/signed-in']) {
      const response = await framed.request(path);
      expect(response.headers.get('x-frame-options')).toBeNull();
      expect(response.headers.get('content-security-policy')).toBe(
        "frame-ancestors 'self' http://gateway.test https://calendar.example.com",
      );
    }
  });

  it('keeps every other page from being framed', async () => {
    for (const path of ['/apps/assistant/', '/apps/assistant/embedded']) {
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
