import {
  type AccountClaims,
  APP_ADMINISTRATOR_CLAIM,
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  NATIVE_SESSION,
  NativeSessionSchema,
} from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createTestPlatform, testAccount, testManifest } from '../support/test-platform.ts';

const claims: AccountClaims = {
  sub: testAccount.id,
  email: testAccount.email,
  name: testAccount.name,
  avatar_seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f',
};

type TestPlatform = Awaited<ReturnType<typeof createTestPlatform>>;

const open = (platform: TestPlatform, body: unknown) =>
  platform.app.request(APP_PROTOCOL_PATHS.nativeSessions, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

const stateOf = async (platform: TestPlatform, authorization: string) =>
  (await (
    await platform.app.request(APP_PROTOCOL_PATHS.session, { headers: { authorization } })
  ).json()) as AppSessionState;

describe('native sessions', () => {
  it('opens an app session from the session code, redeemed by the app as itself', async () => {
    const platform = await createTestPlatform();
    const code = platform.core.nativeSessionCode({
      claims: { ...claims, [APP_ADMINISTRATOR_CLAIM]: true },
      // A permission outside the manifest is no permission of this app.
      permissions: ['account:read', 'notes.note:read', 'notes.folder:read'],
    });

    const response = await open(platform, { code });

    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('set-cookie')).toBeNull();
    const session = NativeSessionSchema.parse(await response.json());
    expect(new Date(session.expiresAt).getTime()).toBeGreaterThan(Date.now());
    const [exchange] = platform.core.state.sessionCodeExchanges;
    expect(Object.fromEntries(exchange ?? [])).toEqual({
      grant_type: NATIVE_SESSION.grantType,
      subject_token: code,
      subject_token_type: NATIVE_SESSION.codeType,
      client_id: testManifest.id,
      client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
      client_assertion: expect.any(String),
    });
    expect(await stateOf(platform, `Bearer ${session.token}`)).toMatchObject({
      status: 'authenticated',
      account: testAccount,
      permissions: ['account:read', 'notes.note:read'],
      administrator: true,
    });
  });

  it('answers 401 for a code the core refuses, a used one included', async () => {
    const platform = await createTestPlatform();
    const code = platform.core.nativeSessionCode({ claims, permissions: ['account:read'] });
    expect((await open(platform, { code })).status).toBe(201);
    expect((await open(platform, { code })).status).toBe(401);
    expect((await open(platform, { code: 'unknown' })).status).toBe(401);
  });

  it('answers 400 without a code', async () => {
    const platform = await createTestPlatform();
    expect((await open(platform, {})).status).toBe(400);
    expect(platform.core.state.sessionCodeExchanges).toHaveLength(0);
  });

  it('answers 409 while the app is not enrolled', async () => {
    const platform = await createTestPlatform({ enrolled: false });
    expect((await open(platform, { code: 'a-code' })).status).toBe(409);
  });

  it("ends with the native client's grant (back-channel logout of its sid)", async () => {
    const platform = await createTestPlatform();
    const code = platform.core.nativeSessionCode({
      claims,
      permissions: ['account:read'],
      sid: 'device-grant-1',
    });
    const { token } = NativeSessionSchema.parse(await (await open(platform, { code })).json());
    const authorization = `Bearer ${token}`;
    expect((await stateOf(platform, authorization)).status).toBe('authenticated');

    const logout = await platform.app.request(APP_PROTOCOL_PATHS.backChannelLogout, {
      method: 'POST',
      body: new URLSearchParams({
        logout_token: await platform.core.logoutToken('device-grant-1', testAccount.id),
      }),
    });

    expect(logout.status).toBe(200);
    expect((await stateOf(platform, authorization)).status).toBe('unauthenticated');
  });

  it("relays to the core with the session's access token", async () => {
    const calls: (string | undefined)[] = [];
    const routes = new Hono().get(CORE_API_PATHS.entityTypes, (context) => {
      calls.push(context.req.header('authorization'));
      return context.json({ types: [] });
    });
    const platform = await createTestPlatform({ routes });
    const code = platform.core.nativeSessionCode({ claims, permissions: ['account:read'] });
    const { token } = NativeSessionSchema.parse(await (await open(platform, { code })).json());

    const relayed = CORE_API_PATHS.entityTypes.slice('/api'.length);
    const response = await platform.app.request(`${APP_PROTOCOL_PATHS.coreRelay}${relayed}`, {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    expect(calls).toEqual(['Bearer native-access-token-1']);
  });
});
