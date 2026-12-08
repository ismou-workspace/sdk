import {
  APP_PROTOCOL_PATHS,
  type AppManifest,
  AppManifestSchema,
  SECURITY_EVENT_CONTENT_TYPE,
  SECURITY_EVENTS,
} from '@ismou-workspace/contracts';
import { describe, expect, it, vi } from 'vitest';
import { createPlatform } from '../../src/platform.ts';
import {
  APP_URL,
  CORE_URL,
  createTestPlatform,
  testAccount,
  testManifest,
} from '../support/test-platform.ts';

const statusOf = async (platform: Awaited<ReturnType<typeof createTestPlatform>>) =>
  ((await (await platform.app.request(APP_PROTOCOL_PATHS.session)).json()) as { status: string })
    .status;

describe('manifest', () => {
  it('serves the declaration completed with the app address, its providers and public key', async () => {
    const platform = await createTestPlatform({
      providers: {
        'notes.folder': { list: async () => [], read: async () => Promise.reject() },
        'notes.note': { list: async () => [], read: async () => Promise.reject() },
      },
    });

    const response = await platform.app.request(APP_PROTOCOL_PATHS.manifest);
    const manifest = AppManifestSchema.parse(await response.json());

    expect(manifest).toMatchObject({
      ...testManifest,
      url: APP_URL,
      provides: {
        'notes.folder': { operations: ['list', 'read'] },
        'notes.note': { operations: ['list', 'read'] },
      },
    });
    expect(manifest.jwks.keys).toEqual([
      expect.objectContaining({ kty: 'EC', crv: 'P-256', alg: 'ES256', use: 'sig' }),
    ]);
    expect(JSON.stringify(manifest)).not.toContain('"d"');
  });

  it('keeps its key across restarts: the key lives in the app database', async () => {
    const platform = await createTestPlatform();
    const manifestOf = async (routes: {
      request: (path: string) => Response | Promise<Response>;
    }) => (await (await routes.request(APP_PROTOCOL_PATHS.manifest)).json()) as AppManifest;

    const restarted = createPlatform({
      database: platform.database,
      config: { appUrl: APP_URL, coreUrl: CORE_URL, manifest: testManifest },
    });

    expect(await manifestOf(restarted.routes)).toEqual(await manifestOf(platform.app));
  });
});

describe('enrollment', () => {
  it('notices the enrollment by itself, then sends its manifest to the core', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const platform = await createTestPlatform({ enrolled: false });
      expect(await statusOf(platform)).toBe('unenrolled');

      platform.core.enroll();
      // Asked at most every 5 seconds while unenrolled.
      expect(await statusOf(platform)).toBe('unenrolled');
      vi.advanceTimersByTime(5_000);
      expect(await statusOf(platform)).toBe('unauthenticated');

      await vi.waitFor(() => expect(platform.core.state.manifests).toHaveLength(1));
      expect(platform.core.state.manifests[0]).toMatchObject({ id: testManifest.id, url: APP_URL });
    } finally {
      vi.useRealTimers();
    }
  });

  it('reuses its token, asking the core once', async () => {
    const platform = await createTestPlatform();
    await statusOf(platform);
    await statusOf(platform);
    expect(platform.core.state.appTokens).toBe(1);
  });
});

describe('security events', () => {
  const push = (platform: Awaited<ReturnType<typeof createTestPlatform>>, token: string) =>
    platform.app.request(APP_PROTOCOL_PATHS.events, {
      method: 'POST',
      headers: { 'content-type': SECURITY_EVENT_CONTENT_TYPE },
      body: token,
    });

  it('becomes unenrolled when the core revokes it, signing everyone out', async () => {
    const platform = await createTestPlatform();
    const cookie = platform.signIn();
    expect(await statusOf(platform)).toBe('unauthenticated');

    platform.core.revoke();
    const response = await push(
      platform,
      await platform.core.securityEvent(SECURITY_EVENTS.appRevoked, testManifest.id),
    );

    expect(response.status).toBe(202);
    expect(await statusOf(platform)).toBe('unenrolled');
    platform.core.enroll();
    const session = await platform.app.request(APP_PROTOCOL_PATHS.session, { headers: { cookie } });
    expect(await session.json()).toMatchObject({ status: 'unenrolled' });
  });

  it('forgets a deleted account: its sessions, then what the app keeps', async () => {
    const forgotten: string[] = [];
    const platform = await createTestPlatform({
      onAccountDeleted: (accountId) => {
        forgotten.push(accountId);
      },
    });
    const cookie = platform.signIn();

    const response = await push(
      platform,
      await platform.core.securityEvent(SECURITY_EVENTS.accountDeleted, testAccount.id),
    );

    expect(response.status).toBe(202);
    expect(forgotten).toEqual([testAccount.id]);
    const session = await platform.app.request(APP_PROTOCOL_PATHS.session, { headers: { cookie } });
    expect(await session.json()).toMatchObject({ status: 'unauthenticated' });
  });

  it('renews the grants of an updated account, whose new ID tokens carry its language', async () => {
    const platform = await createTestPlatform();
    const cookie = platform.signIn();
    const other = platform.signIn({ account: { ...testAccount, id: 'someone-else' } });

    const response = await push(
      platform,
      await platform.core.securityEvent(SECURITY_EVENTS.accountUpdated, testAccount.id),
    );

    expect(response.status).toBe(202);
    expect(platform.sessionOf(cookie).accessTokenExpiresAt.getTime()).toBe(0);
    expect(platform.sessionOf(other).accessTokenExpiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('refuses events the core did not sign, and the revocation of another app', async () => {
    const platform = await createTestPlatform();
    const forged = await platform.core.forgedSecurityEvent(
      SECURITY_EVENTS.appRevoked,
      testManifest.id,
    );
    expect((await push(platform, forged)).status).toBe(401);
    const elsewhere = await platform.core.securityEvent(SECURITY_EVENTS.appRevoked, 'drive');
    expect((await push(platform, elsewhere)).status).toBe(400);
    expect(await statusOf(platform)).toBe('unauthenticated');
  });
});
