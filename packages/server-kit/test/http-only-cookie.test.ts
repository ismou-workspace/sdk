import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createHttpOnlyCookie } from '../src/http-only-cookie.ts';

function appWith(options: { secure: boolean }) {
  const cookie = createHttpOnlyCookie({
    owner: 'core',
    purpose: 'session',
    ttlMs: 90_500,
    ...options,
  });
  const app = new Hono()
    .get('/write', (context) => {
      cookie.write(context, 'token');
      return context.body(null);
    })
    .get('/read', (context) => context.text(cookie.read(context) ?? 'none'))
    .get('/clear', (context) => {
      cookie.clear(context);
      return context.body(null);
    });
  return { cookie, app };
}

describe('createHttpOnlyCookie', () => {
  it('writes an HttpOnly, SameSite=Lax cookie living for the ttl, in whole seconds', async () => {
    const { cookie, app } = appWith({ secure: false });
    const header = (await app.request('/write')).headers.get('set-cookie') ?? '';

    expect(cookie.name).toBe('ismou_core_session');
    expect(header).toContain('ismou_core_session=token');
    expect(header).toMatch(/HttpOnly/i);
    expect(header).toMatch(/SameSite=Lax/i);
    expect(header).toContain('Path=/');
    expect(header).toContain('Max-Age=90');
    expect(header).not.toMatch(/Secure/i);
  });

  it('is host-only and Secure under the __Host- prefix when secure', async () => {
    const { cookie, app } = appWith({ secure: true });
    const header = (await app.request('/write')).headers.get('set-cookie') ?? '';

    expect(cookie.name).toBe('__Host-ismou_core_session');
    expect(header).toMatch(/Secure/i);
    expect(header).not.toMatch(/Domain=/i);
  });

  it('reads its own cookie only, and clears it', async () => {
    const { app } = appWith({ secure: false });
    const read = (cookie: string) => app.request('/read', { headers: { cookie } });

    expect(await (await read('ismou_core_session=abc')).text()).toBe('abc');
    expect(await (await read('ismou_other_session=abc')).text()).toBe('none');
    const cleared = (await app.request('/clear')).headers.get('set-cookie') ?? '';
    expect(cleared).toContain('ismou_core_session=;');
    expect(cleared).toMatch(/Max-Age=0/i);
  });
});
