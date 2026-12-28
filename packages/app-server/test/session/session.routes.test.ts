import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  DEFAULT_PREFERENCES,
} from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import {
  APP_URL,
  CORE_URL,
  createTestPlatform,
  SESSION_COOKIE,
  testAccount,
  testManifest,
} from '../support/test-platform.ts';

describe('session route', () => {
  it('reports an unenrolled app with its manifest, to paste into the core', async () => {
    const { app } = await createTestPlatform({ enrolled: false });
    const response = await app.request(APP_PROTOCOL_PATHS.session);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const state = (await response.json()) as AppSessionState;
    expect(state).toMatchObject({
      status: 'unenrolled',
      coreUrl: CORE_URL,
      manifest: { ...testManifest, url: APP_URL, provides: {} },
    });
  });

  it('reports an unauthenticated browser with the sign-in URL', async () => {
    const platform = await createTestPlatform();
    const response = await platform.app.request(APP_PROTOCOL_PATHS.session, {
      headers: { cookie: `${SESSION_COOKIE}=unknown` },
    });
    expect(await response.json()).toEqual<AppSessionState>({
      status: 'unauthenticated',
      signInUrl: `${APP_URL}${APP_PROTOCOL_PATHS.signIn}`,
    });
  });

  it('reports the signed-in account and its granted permissions', async () => {
    const platform = await createTestPlatform();
    const cookie = platform.signIn();
    expect(cookie).toMatch(new RegExp(`^${SESSION_COOKIE}=`));
    const response = await platform.app.request(APP_PROTOCOL_PATHS.session, {
      headers: { cookie },
    });
    expect(await response.json()).toEqual<AppSessionState>({
      status: 'authenticated',
      appId: testManifest.id,
      account: testAccount,
      permissions: ['account:read', 'notes.note:read'],
      preferences: DEFAULT_PREFERENCES,
      administrator: false,
      coreUrl: CORE_URL,
    });
  });

  it('drops an expired session', async () => {
    const platform = await createTestPlatform();
    const cookie = platform.signIn({ expiresAt: new Date(Date.now() - 1) });
    const response = await platform.app.request(APP_PROTOCOL_PATHS.session, {
      headers: { cookie },
    });
    expect(await response.json()).toMatchObject({ status: 'unauthenticated' });
  });
});

describe('callback route', () => {
  it('rejects a callback without a matching sign-in attempt', async () => {
    const platform = await createTestPlatform();
    const response = await platform.app.request(
      `${APP_PROTOCOL_PATHS.callback}?code=abc&state=forged`,
    );
    expect(response.status).toBe(400);
  });
});

describe('sign-out route', () => {
  it('deletes the session and returns to the app when unenrolled', async () => {
    const platform = await createTestPlatform({ enrolled: false });
    const cookie = platform.signIn();
    const response = await platform.app.request(APP_PROTOCOL_PATHS.signOut, {
      method: 'POST',
      headers: { cookie },
    });
    expect(await response.json()).toEqual({ redirectTo: APP_URL });
    expect(response.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=;`);
  });

  it('sends the browser to end its core session, which signs it out everywhere', async () => {
    const platform = await createTestPlatform();
    const cookie = platform.signIn();
    const response = await platform.app.request(APP_PROTOCOL_PATHS.signOut, {
      method: 'POST',
      headers: { cookie },
    });
    const { redirectTo } = (await response.json()) as { redirectTo: string };
    const endSession = new URL(redirectTo);
    expect(`${endSession.origin}${endSession.pathname}`).toBe(`${CORE_URL}/oidc/session/end`);
    expect(endSession.searchParams.get('post_logout_redirect_uri')).toBe(APP_URL);
    expect(endSession.searchParams.get('id_token_hint')).toBe('test-id-token');
  });
});

describe('back-channel logout', () => {
  const logOut = async (platform: Awaited<ReturnType<typeof createTestPlatform>>, token: string) =>
    platform.app.request(APP_PROTOCOL_PATHS.backChannelLogout, {
      method: 'POST',
      body: new URLSearchParams({ logout_token: token }),
    });
  const sessionOf = async (
    platform: Awaited<ReturnType<typeof createTestPlatform>>,
    cookie: string,
  ) =>
    (
      (await (
        await platform.app.request(APP_PROTOCOL_PATHS.session, { headers: { cookie } })
      ).json()) as AppSessionState
    ).status;

  it('ends the app sessions of the core session it names, and only those', async () => {
    const platform = await createTestPlatform();
    const ended = platform.signIn({ sid: 'core-session-1' });
    const other = platform.signIn({ sid: 'core-session-2' });

    const response = await logOut(
      platform,
      await platform.core.logoutToken('core-session-1', testAccount.id),
    );

    expect(response.status).toBe(200);
    expect(await sessionOf(platform, ended)).toBe('unauthenticated');
    expect(await sessionOf(platform, other)).toBe('authenticated');
  });

  it('refuses a token the core did not sign, or that is not a logout token', async () => {
    const platform = await createTestPlatform();
    const cookie = platform.signIn({ sid: 'core-session-1' });

    expect((await logOut(platform, 'not-a-jwt')).status).toBe(401);
    const event = await platform.core.securityEvent('urn:ismou:event:app-revoked', testManifest.id);
    expect((await logOut(platform, event)).status).toBe(400);
    expect(await sessionOf(platform, cookie)).toBe('authenticated');
  });
});
