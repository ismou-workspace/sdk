import { APP_PROTOCOL_PATHS, SECURITY_EVENTS } from '@ismou-workspace/contracts';
import { createSilentLogger, handleError } from '@ismou-workspace/server-kit';
import { describe, expect, it, vi } from 'vitest';
import { createAccountDeletionService } from '../../src/account-deletion/account-deletion.service.ts';
import { createSecurityEventRoutes } from '../../src/events/security-event.routes.ts';

/** The routes, the core's token verified as whatever claims `claims` holds. */
function setup(claims: Record<string, unknown>) {
  const spies = {
    forget: vi.fn(),
    deleteByAccount: vi.fn(),
    expireGrantsOf: vi.fn(),
  };
  const routes = createSecurityEventRoutes({
    appId: 'notes',
    oidcClient: { verifyCoreToken: async () => claims as never },
    enrollment: { forget: spies.forget },
    accountDeletionService: createAccountDeletionService({
      sessions: { deleteByAccount: spies.deleteByAccount },
      logger: createSilentLogger(),
    }),
    sessions: { expireGrantsOf: spies.expireGrantsOf },
  });
  routes.onError(handleError);
  const push = () => routes.request(APP_PROTOCOL_PATHS.events, { method: 'POST', body: 'token' });
  return { push, ...spies };
}

describe('security event routes', () => {
  it.each([
    ['no event', { sub: 'a', events: {} }],
    ['no events at all', { sub: 'a' }],
    ['two events', { sub: 'a', events: { [SECURITY_EVENTS.accountDeleted]: {}, other: {} } }],
    ['an unknown event', { sub: 'a', events: { 'urn:ismou:event:made-up': {} } }],
    ['no subject', { events: { [SECURITY_EVENTS.accountDeleted]: {} } }],
  ])('refuse a token carrying %s, changing nothing', async (_, claims) => {
    const { push, forget, deleteByAccount, expireGrantsOf } = setup(claims);

    expect((await push()).status).toBe(400);
    expect(forget).not.toHaveBeenCalled();
    expect(deleteByAccount).not.toHaveBeenCalled();
    expect(expireGrantsOf).not.toHaveBeenCalled();
  });

  it('revokes the enrollment only when the subject is this app', async () => {
    const other = setup({ sub: 'drive', events: { [SECURITY_EVENTS.appRevoked]: {} } });
    expect((await other.push()).status).toBe(400);
    expect(other.forget).not.toHaveBeenCalled();

    const own = setup({ sub: 'notes', events: { [SECURITY_EVENTS.appRevoked]: {} } });
    expect((await own.push()).status).toBe(202);
    expect(own.forget).toHaveBeenCalledOnce();
  });
});
