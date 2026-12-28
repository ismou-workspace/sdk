import { APP_PROTOCOL_PATHS, fillPath } from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import { createTestCore } from '../src/testing/index.ts';
import {
  CORE_URL,
  createTestPlatform,
  testAccount,
  testManifest,
} from './support/test-platform.ts';
import { createToolProvider } from './support/test-providers.ts';

const accountId = testAccount.id;

/** One call of each row of the token table, each with its own kind of token. */
async function createCalls() {
  const { app, core } = await createTestPlatform({
    providers: createToolProvider().providers,
    config: {
      manifest: { ...testManifest, settings: { scopes: ['account'], place: 'apps' } },
    },
    settings: {
      account: {
        overview: () => ({ summary: '', entries: [] }),
        pages: { main: { page: () => ({ title: 'Main', blocks: [] }) } },
      },
    },
    accountData: { usage: async () => ({ bytes: 1, trashBytes: 0 }) },
  });
  const tokens = {
    provider: () => core.providerToken({ ownerId: accountId, permission: 'notes.note:read' }),
    settings: () => core.settingsToken({ accountId, scope: 'account' }),
    usage: () => core.accountDataToken({ accountId, kind: 'usage' }),
  };
  const paths = {
    provider: fillPath(APP_PROTOCOL_PATHS.providedEntities, { type: 'notes.note' }),
    settings: fillPath(APP_PROTOCOL_PATHS.settingsOverview, { scope: 'account' }),
    usage: APP_PROTOCOL_PATHS.usage,
  };
  const call = (path: string, token?: string) =>
    app.request(path, token ? { headers: { authorization: `Bearer ${token}` } } : {});
  return { app, core, tokens, paths, call };
}

const rows = ['provider', 'settings', 'usage'] as const;

describe('the tokens of the core', () => {
  it.each(rows)('open the %s call they were made for', async (row) => {
    const { tokens, paths, call } = await createCalls();
    expect((await call(paths[row], await tokens[row]())).status).toBe(200);
  });

  it.each(rows)('are needed for the %s call: 401 without one', async (row) => {
    const { paths, call } = await createCalls();
    expect((await call(paths[row])).status).toBe(401);
    expect((await call(paths[row], 'not-a-token')).status).toBe(401);
  });

  it.each(rows)('answer 403 on the %s call when made for another', async (row) => {
    const { tokens, paths, call } = await createCalls();
    for (const other of rows.filter((name) => name !== row)) {
      expect((await call(paths[row], await tokens[other]())).status).toBe(403);
    }
  });

  it('answer 403 with another scope or kind, 404 for what the app lacks', async () => {
    const { core, call } = await createCalls();
    const administration = await core.settingsToken({ accountId, scope: 'administration' });
    const trash = await core.accountDataToken({ accountId, kind: 'trash' });
    const account = fillPath(APP_PROTOCOL_PATHS.settingsOverview, { scope: 'account' });
    const none = fillPath(APP_PROTOCOL_PATHS.settingsOverview, { scope: 'administration' });

    expect((await call(account, administration)).status).toBe(403);
    expect((await call(APP_PROTOCOL_PATHS.usage, trash)).status).toBe(403);
    expect((await call(none, administration)).status).toBe(404);
    expect((await call(APP_PROTOCOL_PATHS.export, trash)).status).toBe(404);
  });

  it('are those of this core only', async () => {
    const { call } = await createCalls();
    const impostor = createTestCore({ coreUrl: CORE_URL, appId: testManifest.id });
    const forged = await impostor.accountDataToken({ accountId, kind: 'usage' });
    expect((await call(APP_PROTOCOL_PATHS.usage, forged)).status).toBe(401);
  });
});
