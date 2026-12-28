import {
  APP_PROTOCOL_PATHS,
  fillPath,
  SETTINGS_CALL_PART,
  SETTINGS_PARAMS,
  type SettingsPage,
  settingsFilePart,
} from '@ismou-workspace/contracts';
import { FieldError } from '@ismou-workspace/server-kit';
import { describe, expect, it } from 'vitest';
import type { SettingsDefinition } from '../../src/settings/settings-definition.ts';
import { createSettingsHandler } from '../../src/settings/settings-handler.ts';
import { createTestPlatform, testAccount, testManifest } from '../support/test-platform.ts';

const manifest = {
  ...testManifest,
  settings: { scopes: ['account' as const], place: 'apps' as const },
};

/** A signature, a list of two pages whose items have a toggle, an action with a form. */
function createDefinition() {
  const state = { signature: 'Ada', muted: new Set<string>(), calls: [] as unknown[] };
  const item = (id: string) => ({
    id,
    title: id,
    field: { kind: 'toggle' as const, id: 'muted', label: 'Muted', value: state.muted.has(id) },
  });
  const page = (): SettingsPage => ({
    title: 'Notes',
    revision: state.signature,
    blocks: [
      {
        block: 'section',
        fields: [
          {
            kind: 'text',
            id: 'signature',
            label: 'Signature',
            value: state.signature,
            maxLength: 10,
          },
          {
            kind: 'text',
            id: 'locked',
            label: 'Locked',
            value: '',
            disabled: 'An administrator set it.',
          },
        ],
        actions: [
          {
            id: 'import',
            label: 'Import',
            form: {
              submit: 'Import',
              blocks: [
                {
                  block: 'section',
                  fields: [
                    { kind: 'file', id: 'archive', label: 'Archive', required: true, maxBytes: 4 },
                    { kind: 'toggle', id: 'replace', label: 'Replace', value: false },
                  ],
                },
              ],
            },
          },
          { id: 'export', label: 'Export', download: true },
          { id: 'wipe', label: 'Wipe' },
          {
            id: 'link',
            label: 'Link',
            form: {
              submit: 'Next',
              blocks: [
                {
                  block: 'section',
                  fields: [
                    { kind: 'secret', id: 'code', label: 'Code', set: false, required: true },
                  ],
                },
              ],
            },
          },
        ],
      },
      { block: 'list', id: 'folders', items: [item('inbox')], cursor: 'more' },
    ],
  });
  const definition: SettingsDefinition = {
    overview: ({ locale }) => ({ summary: locale, entries: [] }),
    pages: {
      main: {
        page,
        fields: {
          signature: ({ value }) => {
            if (value === 'no') throw new FieldError({ signature: 'Not this one.' });
            state.signature = String(value);
          },
          locked: () => {},
          'folders/muted': ({ item: id = '', value }) => {
            if (value) state.muted.add(id);
          },
        },
        lists: { folders: () => ({ items: [item('archive')] }) },
      },
    },
    actions: {
      // Declared here only: no page says it asks for the password.
      wipe: {
        password: true,
        run: () => {
          state.calls.push('wiped');
          return {
            reveal: { title: 'Gone', value: 'x', actions: [{ id: 'wipe', label: 'Again' }] },
          };
        },
      },
      link: {
        step: ({ input }) =>
          'host' in input
            ? {
                submit: 'Link',
                blocks: [
                  {
                    block: 'section',
                    fields: [
                      { kind: 'text', id: 'host', label: 'Host', value: '', required: true },
                    ],
                  },
                ],
              }
            : undefined,
        run: ({ input }) => {
          state.calls.push(input);
          return {};
        },
      },
      import: ({ input, files, of }) => {
        state.calls.push({ input, file: files.archive?.name, of });
        return { message: 'Imported' };
      },
      export: () =>
        new Response('zip', {
          headers: { 'content-disposition': 'attachment; filename="a.zip"' },
        }),
    },
  };
  return { state, definition };
}

async function createSettingsTest() {
  const { state, definition } = createDefinition();
  const test = await createTestPlatform({
    config: { manifest },
    settings: { account: definition },
  });
  const pagePath = fillPath(APP_PROTOCOL_PATHS.settingsPage, { scope: 'account', page: 'main' });
  const call = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    const token = await test.core.settingsToken({ accountId: testAccount.id, scope: 'account' });
    headers.set('authorization', `Bearer ${token}`);
    if (typeof init.body === 'string') headers.set('content-type', 'application/json');
    return test.app.request(path, { ...init, headers });
  };
  const patch = (values: Record<string, unknown>, more: object = {}) =>
    call(pagePath, { method: 'PATCH', body: JSON.stringify({ values, ...more }) });
  const action = (name: string) =>
    fillPath(APP_PROTOCOL_PATHS.settingsAction, { scope: 'account', action: name });
  return { ...test, state, call, patch, pagePath, action };
}

describe('settings routes', () => {
  it('answer in the language asked, and keep nothing in caches', async () => {
    const { call } = await createSettingsTest();
    const path = fillPath(APP_PROTOCOL_PATHS.settingsOverview, { scope: 'account' });

    const response = await call(`${path}?${SETTINGS_PARAMS.locale}=fr`);

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ summary: 'fr', entries: [] });
  });

  it('tell the app whether the account administers the platform, from its token', async () => {
    const test = await createTestPlatform({
      config: { manifest },
      settings: {
        account: {
          overview: ({ administrator }) => ({ summary: String(administrator), entries: [] }),
          pages: { main: { page: () => ({ title: 'Notes', blocks: [] }) } },
        },
      },
    });
    const summary = async (administrator: boolean) => {
      const token = await test.core.settingsToken({
        accountId: testAccount.id,
        scope: 'account',
        administrator,
      });
      const path = fillPath(APP_PROTOCOL_PATHS.settingsOverview, { scope: 'account' });
      const response = await test.app.request(path, {
        headers: { authorization: `Bearer ${token}` },
      });
      return ((await response.json()) as { summary: string }).summary;
    };

    expect(await summary(true)).toBe('true');
    expect(await summary(false)).toBe('false');
  });

  it('change what a PATCH holds and answer the page as it now is', async () => {
    const { patch } = await createSettingsTest();

    const response = await patch({ signature: 'Grace' }, { revision: 'Ada' });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ revision: 'Grace' });
  });

  it('take a PATCH whole or not at all', async () => {
    const { patch, state } = await createSettingsTest();

    const response = await patch({
      signature: 'Grace',
      locked: 'x',
      nope: 1,
    });

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      error: { fields: { locked: 'An administrator set it.', nope: 'This can’t be changed.' } },
    });
    expect((await patch({ signature: 'far too long a name' })).status).toBe(422);
    expect((await patch({ signature: true })).status).toBe(422);
    expect((await patch({ signature: 'no' })).status).toBe(422);
    expect(state.signature).toBe('Ada');
  });

  it('refuse a change of a page that changed meanwhile', async () => {
    const { patch } = await createSettingsTest();
    expect((await patch({ signature: 'B' }, { revision: 'Old' })).status).toBe(409);
  });

  it('change the field of an item, even one further down its list', async () => {
    const { patch, state } = await createSettingsTest();

    expect(
      (await patch({ muted: true }, { in: { list: 'folders', item: 'archive' } })).status,
    ).toBe(200);
    expect((await patch({ muted: true }, { in: { list: 'folders', item: 'gone' } })).status).toBe(
      404,
    );
    expect([...state.muted]).toEqual(['archive']);
  });

  it('read more of a list', async () => {
    const { call } = await createSettingsTest();
    const path = fillPath(APP_PROTOCOL_PATHS.settingsList, {
      scope: 'account',
      page: 'main',
      list: 'folders',
    });
    expect(await (await call(path)).json()).toMatchObject({ items: [{ id: 'archive' }] });
    expect((await call(path.replace('folders', 'constructor'))).status).toBe(404);
  });

  it("check an action's input against the form the page offers, then run it", async () => {
    const { call, action, state } = await createSettingsTest();
    const send = (content: string | undefined, input: object = {}) => {
      const form = new FormData();
      form.set(SETTINGS_CALL_PART, JSON.stringify({ input }));
      if (content) form.set(settingsFilePart('archive'), new File([content], 'a.zip'));
      return call(`${action('import')}?of=m1`, { method: 'POST', body: form });
    };

    expect((await send(undefined)).status).toBe(422);
    expect((await send('too large')).status).toBe(422);
    expect((await send('ok', { replace: 'yes' })).status).toBe(422);
    expect((await send('ok', { other: 1 })).status).toBe(422);
    expect(await (await send('ok', { replace: true })).json()).toEqual({ message: 'Imported' });
    expect(state.calls).toEqual([{ input: { replace: true }, file: 'a.zip', of: 'm1' }]);
  });

  it('check a later step against the form the action says it submits', async () => {
    const { call, action, state } = await createSettingsTest();
    const send = (input: object) =>
      call(action('link'), { method: 'POST', body: JSON.stringify({ input }) });

    // The first step, against the form the page offers.
    expect((await send({})).status).toBe(422);
    expect((await send({ code: 'a', port: 1 })).status).toBe(422);
    expect((await send({ code: 'a' })).status).toBe(200);
    // The later one has its own fields and requirements, and no others.
    expect((await send({ host: 'mail.example' })).status).toBe(200);
    expect((await send({ host: '' })).status).toBe(422);
    expect((await send({ host: 'mail.example', code: 'a' })).status).toBe(422);
    expect(state.calls).toEqual([{ code: 'a' }, { host: 'mail.example' }]);
  });

  it('answer a download as the file it is', async () => {
    const { call, action } = await createSettingsTest();
    const response = await call(action('export'), {
      method: 'POST',
      body: JSON.stringify({ input: {} }),
    });
    expect(response.headers.get('content-disposition')).toContain('a.zip');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toBe('zip');
  });
});

describe('a piece without its handler', () => {
  const call = { accountId: testAccount.id, locale: 'en', of: undefined, vocabulary: 1 } as const;
  const definition: SettingsDefinition = {
    overview: () => ({ summary: '', entries: [] }),
    pages: {
      main: {
        page: () => ({
          title: 'Main',
          blocks: [
            {
              block: 'section',
              fields: [{ kind: 'toggle', id: 'a', label: 'A', value: true }],
              actions: [{ id: 'go', label: 'Go' }],
            },
            { block: 'list', id: 'l', items: [], reorder: true, search: true },
          ],
        }),
      },
    },
  };

  it('stops the page outside production', async () => {
    const handler = createSettingsHandler({ account: definition }, { strict: true });
    await expect(handler.page('account', 'main', call)).rejects.toThrow('has no handler');
  });

  it('is sent disabled in production', async () => {
    const handler = createSettingsHandler({ account: definition }, { strict: false });
    expect((await handler.page('account', 'main', call)).blocks).toEqual([
      {
        block: 'section',
        fields: [expect.objectContaining({ disabled: 'Not available for now.' })],
        actions: [expect.objectContaining({ disabled: 'Not available for now.' })],
      },
      { block: 'list', id: 'l', items: [] },
    ]);
  });
});

describe('the settings a platform is given', () => {
  const definition = createDefinition().definition;

  it('must be those the manifest declares, each with a main page', async () => {
    await expect(createTestPlatform({ config: { manifest } })).rejects.toThrow(
      'Give the "account" settings',
    );
    await expect(createTestPlatform({ settings: { account: definition } })).rejects.toThrow(
      'Declare the "account" settings',
    );
    await expect(
      createTestPlatform({
        config: { manifest },
        settings: { account: { ...definition, pages: {} } },
      }),
    ).rejects.toThrow('no "main" page');
  });

  describe('an action declared to need the password', () => {
    const wipe = async (
      test: Awaited<ReturnType<typeof createSettingsTest>>,
      confirmed: string | undefined,
      path = test.action('wipe'),
    ) => {
      const token = await test.core.settingsToken({
        accountId: testAccount.id,
        scope: 'account',
        confirmed,
      });
      return test.app.request(path, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ input: {} }),
      });
    };

    it('is refused unless the core vouches for this very action', async () => {
      const test = await createSettingsTest();
      for (const path of [test.action('wipe'), `${test.action('wipe')}?page=main&of=x`]) {
        expect((await wipe(test, undefined, path)).status).toBe(403);
        expect((await wipe(test, 'import', path)).status).toBe(403);
      }
      expect(test.state.calls).toEqual([]);
    });

    it('runs once checked, and every piece offering it asks for the password', async () => {
      const test = await createSettingsTest();

      const page = (await (await test.call(test.pagePath)).json()) as SettingsPage;
      const done = await wipe(test, 'wipe');

      expect(JSON.stringify(page)).toContain('"id":"wipe","label":"Wipe","password":true');
      expect(await done.json()).toMatchObject({
        reveal: { actions: [{ id: 'wipe', password: true }] },
      });
      expect(test.state.calls).toEqual(['wiped']);
    });
  });

  it('refuses a page promising a password no declaration asks for', async () => {
    const definition: SettingsDefinition = {
      overview: () => ({ summary: '', entries: [] }),
      pages: {
        main: {
          page: () => ({
            title: 'P',
            blocks: [],
            actions: [{ id: 'go', label: 'Go', password: true }],
          }),
        },
      },
      actions: { go: () => ({}) },
    };
    const handler = createSettingsHandler({ account: definition }, { strict: false });
    const call = { accountId: 'a', locale: 'en' as const, of: undefined, vocabulary: 1 };

    expect((await handler.page('account', 'main', call)).actions?.[0]?.disabled).toBeDefined();
    await expect(
      createSettingsHandler({ account: definition }, { strict: true }).page(
        'account',
        'main',
        call,
      ),
    ).rejects.toThrow('password of "go"');
  });
});
