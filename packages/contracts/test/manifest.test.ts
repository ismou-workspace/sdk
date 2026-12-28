import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  APP_PROTOCOL_PATHS,
  type AppManifest,
  AppManifestSchema,
  appEndpointWith,
  coreSettingsUrl,
} from '../src/app-protocol.ts';
import { textSuit } from '../src/command-suits.ts';
import { CORE_RELAYED_PATHS, LauncherSchema } from '../src/core-api.ts';
import { defineEntityType } from '../src/entity-types.ts';
import * as contracts from '../src/index.ts';
import { noteType } from './support/note-type.ts';

const manifest: AppManifest = {
  id: 'notes',
  name: 'Notes',
  permissions: ['notes.note:read'],
  url: 'http://localhost:4100',
  types: [noteType],
  provides: { 'notes.note': { operations: ['list', 'read'], tools: [] } },
  accountData: [],
  jwks: {
    keys: [{ kty: 'EC', crv: 'P-256', x: 'x', y: 'y', kid: 'key', alg: 'ES256', use: 'sig' }],
  },
};
const command = { id: 'new-note', icon: 'note', path: '/new' };
const messages = { en: { commands: { 'new-note': { label: 'New note', keywords: [] } } } };

const problemsOf = (change: Record<string, unknown>) =>
  AppManifestSchema.safeParse({ ...manifest, ...change }).error?.issues.map(
    ({ message }) => message,
  ) ?? [];

describe('a manifest', () => {
  it('declares its looks, settings, commands, search and schemes', () => {
    const declared = {
      ...manifest,
      tint: 'mint',
      goKey: 'n',
      settings: { scopes: ['account'], place: 'apps' },
      commands: [{ ...command, shortcut: 'c', accepts: 'text', suits: 'sentence' }],
      search: '/search',
      opens: { 'web+note': '/open?kind=note' },
      messages,
      accountData: ['usage', 'trash'],
    };
    expect(AppManifestSchema.parse(declared)).toEqual(declared);
  });

  it.each([
    [{ settings: { scopes: ['account', 'account'] } }, 'A settings scope is declared twice.'],
    [
      { settings: { scopes: ['account'], place: 'sources' } },
      'A source is not listed (`listed: false`).',
    ],
    [{ commands: [command, command], messages }, 'A command is declared twice.'],
    [{ commands: [command] }, 'The en messages lack the command `new-note`.'],
    [
      { commands: [{ ...command, suits: 'date' }], messages },
      "The command `new-note` suits a text it doesn't accept.",
    ],
    [
      { provides: { 'notes.note': { operations: ['list', 'read'], tools: ['add'] } } },
      '`add` is not a tool of `notes.note`.',
    ],
  ])('refuses %j', (change, problem) => {
    expect(problemsOf(change)).toContain(problem);
  });

  it('refuses a scheme the browser reads itself, and a command leading off the app', () => {
    expect(problemsOf({ opens: { javascript: '/x' } })).not.toEqual([]);
    expect(problemsOf({ commands: [{ ...command, path: '//x' }], messages })).not.toEqual([]);
  });

  it('refuses two tools the model would name alike', () => {
    const type = (id: string) =>
      defineEntityType({
        id,
        version: 1,
        parent: null,
        titleFields: ['text'],
        data: z.object({ text: z.string() }),
        permissions: { read: null, share: 'read' },
        operations: { list: 'read', read: 'read' },
        tools: {
          add: {
            description: 'Add one.',
            input: z.object({}),
            permission: 'read',
            target: 'none',
            effect: 'change',
          },
        },
        messages: {
          en: {
            name: 'N',
            plural: 'N',
            permissions: {
              read: { label: 'Read', description: '' },
              share: { label: 'Share', description: '' },
            },
            operations: {},
            tools: { add: { name: 'Add', done: 'Added' } },
          },
        },
      });
    expect(problemsOf({ types: [noteType, type('notes.list'), type('notes.tag')] })).toEqual([
      '`notes.tag` and `notes.list` both name a tool `notes_add`.',
    ]);
  });
});

describe('addresses', () => {
  it('set a value in the query of an app’s page', () => {
    expect(appEndpointWith('https://mail.x.test', '/search?a=1', 'q', 'a b')).toBe(
      'https://mail.x.test/search?a=1&q=a+b',
    );
  });

  it('lead to a page of the core’s settings', () => {
    const core = 'https://core.test/';
    expect(coreSettingsUrl(core, { place: 'apps', appId: 'mail', page: 'main' })).toBe(
      'https://core.test/settings/apps/mail',
    );
    expect(
      coreSettingsUrl(core, { place: 'admin', appId: 'mail', page: 'domain', of: 'd 1' }),
    ).toBe('https://core.test/settings/admin/services/mail/domain?of=d+1');
  });
});

describe('the core for an app', () => {
  it('is reached through the relay at these paths only', () => {
    expect(CORE_RELAYED_PATHS).toEqual([
      '/api/changes',
      '/api/entities',
      '/api/entity-types',
      '/api/directory',
      '/api/launcher',
      '/api/preferences/display',
      '/api/usage/summary',
    ]);
  });

  it('answers a launcher of apps and Settings, with its bar and schemes', () => {
    const launcher = {
      entries: [
        {
          id: 'settings',
          kind: 'settings',
          name: 'Settings',
          url: 'https://core.test/settings',
          iconUrl: 'https://core.test/settings.svg',
          tint: null,
          hasSettings: false,
        },
      ],
      bar: { url: 'https://core.test/bar' },
      administers: false,
      opens: ['mailto'],
    };
    expect(LauncherSchema.parse(launcher)).toMatchObject(launcher);
  });

  it('has no path left of the pages it replaced', () => {
    expect(contracts).not.toHaveProperty('CORE_ADMIN_APPS_PAGE_PATH');
    expect(contracts.CORE_PROTOCOL_PATHS).not.toHaveProperty('accountPage');
    expect(APP_PROTOCOL_PATHS.providedTool).toContain('/tools/:tool');
  });
});

describe('textSuit', () => {
  it.each([
    ['write to ada@example.com', 'email'],
    ['dentiste demain 16h', 'date'],
    ['remember to buy bread for the whole family', 'sentence'],
    ['boat', undefined],
  ])('reads %s as %s', (text, suit) => {
    expect(textSuit(text)).toBe(suit);
  });
});
