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

describe('requirePermissions with a native session', () => {
  it("exposes its account and app session, as a browser's", async () => {
    const { app, nativeSignIn } = await createGuardedApp();
    const authorization = nativeSignIn({ administrator: true });
    const response = await app.request('/guarded', { headers: { authorization } });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      account: testAccount,
      appId: testManifest.id,
      permissions: ['account:read', 'notes.note:read'],
      administrator: true,
      hasSession: true,
    });
  });

  it('answers 403 when a permission was not granted', async () => {
    const { app, nativeSignIn } = await createGuardedApp();
    const authorization = nativeSignIn({ permissions: ['account:read'] });
    expect((await app.request('/guarded', { headers: { authorization } })).status).toBe(403);
  });

  it('answers 401 for an unknown or expired session', async () => {
    const { app, nativeSignIn } = await createGuardedApp();
    for (const authorization of [
      'Bearer not-a-session',
      nativeSignIn({ expiresAt: new Date(Date.now() - 1) }),
    ]) {
      expect((await app.request('/guarded', { headers: { authorization } })).status).toBe(401);
    }
  });

  it('is authenticated by the Bearer token alone, a session cookie ignored', async () => {
    const { app, signIn } = await createGuardedApp();
    const cookie = signIn();
    const response = await app.request('/guarded', {
      headers: { authorization: 'Bearer not-a-session', cookie },
    });
    expect(response.status).toBe(401);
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
