import {
  CORE_API_PATHS,
  ENTITY_GRANT,
  type EntityGrantTarget,
  fillPath,
} from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { noteType } from '../support/note-types.ts';
import { createTestPlatform, testAccount } from '../support/test-platform.ts';

const target: EntityGrantTarget = {
  type: noteType.id,
  providerId: 'drive',
  ownerId: testAccount.id,
  id: 'n1',
  via: null,
};

/** A refresh the test core grants: a new access token. */
const refreshed = () => ({
  access_token: 'refreshed-access-token',
  refresh_token: 'refreshed-refresh-token',
  token_type: 'Bearer',
  expires_in: 600,
  scope: 'account:read notes.note:read',
});

describe('entity grants', () => {
  it("exchange the session's access token for a grant of one entity", async () => {
    const { core, platform, signIn, sessionOf } = await createTestPlatform();
    const session = sessionOf(signIn());

    const grant = await platform.entityGrants.exchange(session, target, ['notes.note:read']);

    expect(grant.accessToken).toBe('entity-grant-1');
    expect(grant.expiresAt.getTime()).toBeGreaterThan(Date.now() + 11 * 60 * 60 * 1000);
    const [form] = core.state.exchanges;
    expect(Object.fromEntries(form ?? [])).toMatchObject({
      grant_type: ENTITY_GRANT.grantType,
      subject_token: 'test-access-token',
      subject_token_type: ENTITY_GRANT.tokenType,
      requested_token_type: ENTITY_GRANT.tokenType,
      scope: 'notes.note:read',
      [ENTITY_GRANT.entityParam]: JSON.stringify(target),
    });
  });

  it("renew the session's access token first when it is about to expire", async () => {
    const { core, platform, signIn, sessionOf } = await createTestPlatform({ refresh: refreshed });
    const session = sessionOf(signIn({ accessTokenExpiresAt: new Date(Date.now() + 1000) }));

    await platform.entityGrants.exchange(session, target, ['notes.note:read']);

    expect(core.state.exchanges[0]?.get('subject_token')).toBe('refreshed-access-token');
  });

  it("refuse what the core refuses, and a session that's gone", async () => {
    const { platform, signIn, sessionOf } = await createTestPlatform({ exchange: () => undefined });
    const session = sessionOf(signIn());

    await expect(
      platform.entityGrants.exchange(session, target, ['notes.note:write']),
    ).rejects.toMatchObject({ status: 403 });

    const expired = sessionOf(signIn({ expiresAt: new Date(Date.now() - 1) }));
    await expect(
      platform.entityGrants.exchange(expired, target, ['notes.note:read']),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('are used with the core as they are, never renewed', async () => {
    const path = fillPath(CORE_API_PATHS.entity, {
      type: 'notes.note',
      providerId: 'drive',
      ownerId: 'owner',
      entityId: 'n1',
    });
    const seen: (string | undefined)[] = [];
    const routes = new Hono().get(path, (context) => {
      seen.push(context.req.header('authorization'));
      return context.json({ error: { message: 'Expired.' } }, 401);
    });
    const { platform, core } = await createTestPlatform({ routes });

    const response = await platform.core.withToken('entity-grant', path);

    expect(response.status).toBe(401);
    expect(seen).toEqual(['Bearer entity-grant']);
    expect(core.state.appTokens).toBe(0);
  });

  it('let the app call the core as itself too', async () => {
    const routes = new Hono().get('/api/whoami', (context) =>
      context.json({ authorization: context.req.header('authorization') }),
    );
    const { platform } = await createTestPlatform({ routes });

    const response = await platform.core.asApp('/api/whoami');

    expect(await response.json()).toEqual({ authorization: 'Bearer app-token-1' });
  });
});
