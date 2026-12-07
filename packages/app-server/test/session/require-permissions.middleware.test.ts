import { type AccountClaims, APP_ADMINISTRATOR_CLAIM } from '@ismou-workspace/contracts';
import { handleError } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import type { RequirePermissionsEnv } from '../../src/session/require-permissions.middleware.ts';
import { createTestPlatform, testAccount, testManifest } from '../support/test-platform.ts';

async function createGuardedApp(manifest = testManifest) {
  const testPlatform = await createTestPlatform({ config: { manifest } });
  const app = new Hono<RequirePermissionsEnv>()
    .get('/guarded', testPlatform.platform.requirePermissions('notes.note:read'), (context) =>
      context.json({
        ...context.get('current'),
        hasSession: context.get('appSession') !== undefined,
      }),
    )
    .onError(handleError);
  return { ...testPlatform, app };
}

describe('requirePermissions', () => {
  it('answers 401 without a session', async () => {
    const { app } = await createGuardedApp();
    const response = await app.request('/guarded');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: { message: expect.any(String) } });
  });

  it('answers 403 when a permission was not granted', async () => {
    const { app, signIn } = await createGuardedApp();
    const cookie = signIn({ permissions: ['account:read'] });
    const response = await app.request('/guarded', { headers: { cookie } });
    expect(response.status).toBe(403);
  });

  it('exposes the current account and its permissions', async () => {
    const { app, signIn } = await createGuardedApp();
    const cookie = signIn();
    const response = await app.request('/guarded', { headers: { cookie } });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      account: testAccount,
      appId: testManifest.id,
      permissions: ['account:read', 'notes.note:read'],
      administrator: false,
      hasSession: true,
    });
  });
});

describe('requirePermissions with an app token', () => {
  const claims: AccountClaims = {
    sub: testAccount.id,
    email: testAccount.email,
    name: testAccount.name,
    avatar_seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f',
  };
  const withToken = (token: string, headers: Record<string, string> = {}) => ({
    headers: { authorization: `Bearer ${token}`, ...headers },
  });

  it('exposes the account it stands for, without an app session', async () => {
    const { app, core } = await createGuardedApp();
    const token = await core.appToken({
      claims: { ...claims, [APP_ADMINISTRATOR_CLAIM]: true },
      // A permission outside the manifest is no permission of this app.
      permissions: ['account:read', 'notes.note:read', 'notes.folder:read'],
    });
    const response = await app.request('/guarded', withToken(token));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      account: testAccount,
      appId: testManifest.id,
      permissions: ['account:read', 'notes.note:read'],
      administrator: true,
      hasSession: false,
    });
  });

  it('keeps what a permission on every type of the manifest covers', async () => {
    const { app, core } = await createGuardedApp({
      ...testManifest,
      permissions: ['account:read', '*:read'],
    });
    const token = await core.appToken({
      claims,
      permissions: ['account:read', 'notes.note:read', 'notes.note:write'],
    });
    const response = await app.request('/guarded', withToken(token));
    expect(response.status).toBe(200);
    expect(((await response.json()) as { permissions: string[] }).permissions).toEqual([
      'account:read',
      'notes.note:read',
    ]);
  });

  it('answers 403 when the account did not allow a permission', async () => {
    const { app, core } = await createGuardedApp();
    const token = await core.appToken({ claims, permissions: ['account:read'] });
    expect((await app.request('/guarded', withToken(token))).status).toBe(403);
  });

  it('answers 401 for a token of another app, of another type or expired', async () => {
    const { app, core } = await createGuardedApp();
    const permissions = ['notes.note:read'];
    for (const token of [
      await core.appToken({ claims, permissions, audience: 'calendar' }),
      await core.appToken({ claims, permissions, type: 'at+jwt' }),
      await core.appToken({ claims, permissions, expiresAt: new Date(Date.now() - 60_000) }),
      'not-a-token',
    ]) {
      expect((await app.request('/guarded', withToken(token))).status).toBe(401);
    }
  });

  it('is authenticated by the token alone, a session cookie ignored', async () => {
    const { app, core, signIn } = await createGuardedApp();
    const cookie = signIn();
    const token = await core.appToken({ claims, permissions: ['notes.note:read'], type: 'at+jwt' });
    expect((await app.request('/guarded', withToken(token, { cookie }))).status).toBe(401);
  });
});

describe('requireAdministrator', () => {
  async function createSettingsApp() {
    const testPlatform = await createTestPlatform();
    const app = new Hono<RequirePermissionsEnv>()
      .get('/settings', testPlatform.platform.requireAdministrator, (context) =>
        context.json({ administrator: context.get('current').administrator }),
      )
      .onError(handleError);
    return { ...testPlatform, app };
  }

  it("lets in administrators of the platform's apps only", async () => {
    const { app, signIn } = await createSettingsApp();
    expect((await app.request('/settings')).status).toBe(401);
    const member = signIn();
    expect((await app.request('/settings', { headers: { cookie: member } })).status).toBe(403);
    const administrator = signIn({ administrator: true });
    const response = await app.request('/settings', { headers: { cookie: administrator } });
    expect(await response.json()).toEqual({ administrator: true });
  });
});
