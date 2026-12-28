import { createLogger } from '@ismou-workspace/server-kit';
import { describe, expect, it } from 'vitest';
import { createEnrollmentService } from '../../src/enrollment/enrollment.service.ts';
import { type AppToken, InvalidClientError } from '../../src/oidc/oidc.client.ts';
import { APP_URL, CORE_URL, testManifest } from '../support/test-platform.ts';

/** The service with a core that grants tokens until it is told to refuse them. */
function setup() {
  const core = { revoked: false, issued: 0 };
  const cleared = { sessions: 0, signInAttempts: 0 };
  const service = createEnrollmentService({
    config: {
      appUrl: APP_URL,
      coreUrl: CORE_URL,
      manifest: testManifest,
      fetch: async () => new Response(null, { status: 204 }),
    },
    oidcClient: {
      requestAppToken: async (): Promise<AppToken> => {
        if (core.revoked) throw new InvalidClientError('invalid_client');
        core.issued += 1;
        return { accessToken: `token-${core.issued}`, expiresAt: new Date(Date.now() + 600_000) };
      },
    },
    manifest: async () => ({
      ...testManifest,
      url: APP_URL,
      provides: {},
      accountData: [],
      jwks: { keys: [] },
    }),
    sessions: {
      deleteAll: () => {
        cleared.sessions += 1;
      },
    },
    signInAttempts: {
      deleteAll: () => {
        cleared.signInAttempts += 1;
      },
    },
    logger: createLogger({ name: 'test', level: 'silent' }),
  });
  return { core, cleared, service };
}

describe('the app token', () => {
  it('forgets the enrollment when a refused token reveals a revocation it never heard of', async () => {
    const { core, cleared, service } = setup();
    const token = await service.appToken();
    expect(token).toBe('token-1');

    // Revoked while the app was down: the event never came, the core refuses the token.
    core.revoked = true;
    expect(await service.renewAppToken(token ?? '')).toBeUndefined();

    expect(cleared).toEqual({ sessions: 1, signInAttempts: 1 });
    expect(await service.isEnrolled()).toBe(false);
  });
});
