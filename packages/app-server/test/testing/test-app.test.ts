import {
  APP_PROTOCOL_PATHS,
  fillPath,
  SETTINGS_PARAMS,
  type SettingsPage,
} from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import type { SettingsDefinition } from '../../src/settings/settings-definition.ts';
import { checkSettings } from '../../src/testing/index.ts';
import { createTestPlatform, testAccount, testManifest } from '../support/test-platform.ts';
import { createToolProvider } from '../support/test-providers.ts';

const accountId = testAccount.id;

let order: string[] = ['a', 'b'];
const definition: SettingsDefinition = {
  overview: () => ({ summary: 'Ready', entries: [{ label: 'Order', page: 'main' }] }),
  pages: {
    main: {
      page: () => ({
        title: 'Notes',
        blocks: [
          {
            block: 'section',
            fields: [
              {
                kind: 'choice',
                id: 'folder',
                label: 'Folder',
                value: null,
                options: [],
                search: true,
              },
            ],
          },
          {
            block: 'list',
            id: 'views',
            reorder: true,
            items: order.map((id) => ({ id, title: id })),
          },
        ],
      }),
      fields: { folder: () => {} },
      orders: {
        views: ({ items }) => {
          order = items;
        },
      },
      options: { folder: ({ query, form }) => [{ value: query, label: form ?? 'page' }] },
    },
  },
};

/** An app using everything `createPlatform` takes of an app, and everything it gives. */
async function createTestApp() {
  return createTestPlatform({
    config: {
      manifest: { ...testManifest, settings: { scopes: ['account'], place: 'apps' } },
    },
    providers: createToolProvider().providers,
    settings: { account: definition },
    accountData: {
      usage: async () => ({ bytes: 3, trashBytes: 1 }),
      async *export() {
        yield { path: 'a.txt', modifiedAt: new Date(0), size: 1, content: 'a' };
      },
      emptyTrash: async () => ({ items: 1, bytes: 1 }),
    },
  });
}

describe('an app against the test core', () => {
  it('declares what it provides and keeps', async () => {
    const { app } = await createTestApp();

    const manifest = await (await app.request(APP_PROTOCOL_PATHS.manifest)).json();

    expect(manifest).toMatchObject({
      accountData: ['usage', 'export', 'trash'],
      provides: { 'notes.note': { tools: ['add', 'rename', 'bin', 'tidy', 'attach'] } },
    });
  });

  it('answers each kind of call with the token the core signs for it', async () => {
    const { app, core } = await createTestApp();
    const call = async (path: string, token: Promise<string>, init: RequestInit = {}) => {
      const headers = {
        authorization: `Bearer ${await token}`,
        'content-type': 'application/json',
      };
      const response = await app.request(path, { ...init, headers });
      expect(response.status, path).toBe(200);
      return response;
    };
    const settings = () => core.settingsToken({ accountId, scope: 'account' });
    const page = { scope: 'account', page: 'main' };

    await call(
      fillPath(APP_PROTOCOL_PATHS.providedTool, { type: 'notes.note', tool: 'bin' }),
      core.providerToken({ ownerId: accountId, permission: 'notes.note:write' }),
      { method: 'POST', body: JSON.stringify({ entity: 'n1', input: {} }) },
    );
    const options = await call(
      `${fillPath(APP_PROTOCOL_PATHS.settingsOptions, { ...page, field: 'folder' })}?${SETTINGS_PARAMS.query}=in&${SETTINGS_PARAMS.form}=add`,
      settings(),
    );
    const reordered = await call(
      fillPath(APP_PROTOCOL_PATHS.settingsListOrder, { ...page, list: 'views' }),
      settings(),
      { method: 'PUT', body: JSON.stringify({ items: ['b', 'a'] }) },
    );
    await call(APP_PROTOCOL_PATHS.usage, core.accountDataToken({ accountId, kind: 'usage' }));
    await call(APP_PROTOCOL_PATHS.export, core.accountDataToken({ accountId, kind: 'export' }));
    await call(APP_PROTOCOL_PATHS.emptyTrash, core.accountDataToken({ accountId, kind: 'trash' }), {
      method: 'POST',
    });

    expect(await options.json()).toEqual({ options: [{ value: 'in', label: 'add' }] });
    const list = ((await reordered.json()) as SettingsPage).blocks[1];
    expect(list?.block === 'list' && list.items.map(({ id }) => id)).toEqual(['b', 'a']);
  });

  it('sends notifications the test core keeps, or refuses', async () => {
    const { platform, core } = await createTestApp();
    const input = {
      accountId,
      level: 'normal' as const,
      messages: { en: { title: 'Shared', body: '' } },
    };

    expect(await platform.notifications.send(input)).toBe('sent');
    await platform.notifications.clear(accountId, 'note:n1');
    core.refuseNotifications(404);
    expect(await platform.notifications.send(input)).toBe('gone');

    expect(core.state.notifications).toEqual([input]);
    expect(core.state.clearedNotifications).toEqual([{ accountId, tag: 'note:n1' }]);
  });

  it('checks its settings pages without a core', async () => {
    const call = { accountId, locale: 'fr', of: undefined, vocabulary: 1 } as const;

    await expect(checkSettings(definition, call)).resolves.toHaveLength(1);
    const { main } = definition.pages;
    if (!main) throw new Error('No main page.');
    await expect(
      checkSettings({ ...definition, pages: { main: { page: main.page } } }, call),
    ).rejects.toThrow('has no handler');
  });
});
