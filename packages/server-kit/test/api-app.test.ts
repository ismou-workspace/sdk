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
        .post('/api/hello', (context) => context.json({ posted: true })),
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
    expect((await post('Bearer app-token')).status).toBe(200);
    expect((await post()).status).toBe(403);
    // A browser may attach Basic credentials on its own.
    expect((await post('Basic dXNlcjpwYXNz')).status).toBe(403);
  });
});
