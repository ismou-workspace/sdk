import { DEFAULT_PREFERENCES } from '@ismou-workspace/contracts';
import { createTestDatabase } from '@ismou-workspace/test-kit';
import { describe, expect, it } from 'vitest';
import { platformTables } from '../../src/platform.tables.ts';
import {
  type AppSession,
  createAppSessionRepository,
} from '../../src/session/app-session.repository.ts';
import { testAccount } from '../support/test-platform.ts';

const MINUTE_MS = 60 * 1000;
const NEW_SEED = '0e1d2c3b-4a59-4687-9a5b-6c7d8e9f0a1b';

function sessionFixture(overrides: Partial<AppSession> = {}): AppSession {
  return {
    tokenHash: 'hash-1',
    account: testAccount,
    preferences: { ...DEFAULT_PREFERENCES, compactRows: true, notifications: 'all' },
    administrator: false,
    permissions: ['notes.note:read'],
    idToken: 'id-token',
    sid: 'sid-1',
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    accessTokenExpiresAt: new Date(Date.now() + MINUTE_MS),
    expiresAt: new Date(Date.now() + MINUTE_MS),
    ...overrides,
  };
}

async function createRepository() {
  return createAppSessionRepository(await createTestDatabase(platformTables));
}

describe('app session repository', () => {
  it('round-trips sessions', async () => {
    const sessions = await createRepository();
    const session = sessionFixture();
    sessions.create(session);
    expect(sessions.find(session.tokenHash)).toEqual(session);
  });

  it('round-trips an uploaded avatar', async () => {
    const sessions = await createRepository();
    const fileId = '3d2c1b0a-9f8e-4d7c-a6b5-4c3d2e1f0a9b';
    const session = sessionFixture({
      account: {
        ...testAccount,
        avatar: { kind: 'file', fileId, url: `http://localhost:4000/files/${fileId}` },
      },
    });
    sessions.create(session);
    expect(sessions.find(session.tokenHash)?.account).toEqual(session.account);
  });

  it('updates the grant of a session', async () => {
    const sessions = await createRepository();
    const session = sessionFixture();
    sessions.create(session);
    const updated = sessions.update(session.tokenHash, {
      ...session,
      account: {
        ...testAccount,
        name: 'Ada Lovelace',
        avatar: { kind: 'generated', seed: NEW_SEED },
      },
      permissions: ['notes.note:read', 'notes.note:write'],
      accessToken: 'next-access-token',
      refreshToken: 'next-refresh-token',
    });
    expect(updated).toMatchObject({
      account: { name: 'Ada Lovelace', avatar: { kind: 'generated', seed: NEW_SEED } },
      permissions: ['notes.note:read', 'notes.note:write'],
      accessToken: 'next-access-token',
      refreshToken: 'next-refresh-token',
      expiresAt: session.expiresAt,
    });
  });

  it('deletes expired sessions only', async () => {
    const sessions = await createRepository();
    sessions.create(sessionFixture({ tokenHash: 'live' }));
    sessions.create(sessionFixture({ tokenHash: 'dead', expiresAt: new Date(Date.now() - 1) }));
    sessions.deleteExpired(new Date());
    expect(sessions.find('live')).toBeDefined();
    expect(sessions.find('dead')).toBeUndefined();
  });
});
