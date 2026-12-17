import { describe, expect, it } from 'vitest';
import {
  type AppManifest,
  AppManifestSchema,
  AppPathSchema,
  appEndpoint,
  appRedirectUri,
  InvalidAppUrlError,
  isLoopbackUrl,
  isWithinAppUrl,
  manifestProblems,
  normalizeAppUrl,
} from '../src/app-protocol.ts';
import { noteType } from './support/note-type.ts';

const manifest: AppManifest = {
  id: 'notes',
  name: 'Notes',
  permissions: ['account:read', 'notes.note:read'],
  url: 'http://localhost:4100',
  types: [noteType],
  provides: { 'notes.note': { operations: ['list', 'read', 'comment'] } },
  jwks: {
    keys: [{ kty: 'EC', crv: 'P-256', x: 'x', y: 'y', kid: 'key', alg: 'ES256', use: 'sig' }],
  },
};

describe('normalizeAppUrl', () => {
  it('keeps the origin and the base path, without trailing slash', () => {
    expect(normalizeAppUrl(' https://Contacts.Example.com ')).toBe('https://contacts.example.com');
    expect(normalizeAppUrl('http://localhost:4100/')).toBe('http://localhost:4100');
    expect(normalizeAppUrl('https://example.com/apps/drive/')).toBe(
      'https://example.com/apps/drive',
    );
  });

  it.each([
    'not a url',
    'ftp://example.com',
    'javascript:alert(1)',
    'https://user:pass@example.com',
    'https://example.com/apps?x=1',
    'https://example.com/#y',
    'https://example.com/Apps/Drive',
    'https://example.com/apps/%20',
  ])('rejects %s', (input) => {
    expect(() => normalizeAppUrl(input)).toThrow(InvalidAppUrlError);
  });
});

describe('protocol urls', () => {
  it('derives the redirect uri from the convention', () => {
    expect(appRedirectUri('http://localhost:4100')).toBe(
      'http://localhost:4100/api/platform/callback',
    );
  });

  it('keeps every endpoint on the app itself', () => {
    expect(appEndpoint('http://localhost:4100', '/icons/document.svg')).toBe(
      'http://localhost:4100/icons/document.svg',
    );
    expect(() => appEndpoint('http://localhost:4100', '//169.254.169.254/latest')).toThrow();
    expect(() => appEndpoint('http://localhost:4100', 'https://example.com/x')).toThrow();
  });

  it('keeps every endpoint under the base path of an app living under one', () => {
    const appUrl = 'https://example.com/apps/drive';
    expect(appRedirectUri(appUrl)).toBe('https://example.com/apps/drive/api/platform/callback');
    expect(appEndpoint(appUrl, '/icons/a.svg?locale=fr')).toBe(
      'https://example.com/apps/drive/icons/a.svg?locale=fr',
    );
    expect(() => appEndpoint(appUrl, '/../../api/accounts')).toThrow();
    expect(() => appEndpoint(appUrl, 'icons/a.svg')).toThrow();
  });

  it('tells whether a url lies within an app', () => {
    const appUrl = 'https://example.com/apps/drive';
    expect(isWithinAppUrl('https://example.com/apps/drive/files', appUrl)).toBe(true);
    expect(isWithinAppUrl('https://example.com/apps/drive', appUrl)).toBe(true);
    expect(isWithinAppUrl('https://example.com/apps/drivex', appUrl)).toBe(false);
    expect(isWithinAppUrl('https://example.com/', appUrl)).toBe(false);
    expect(isWithinAppUrl('https://example.com/anything', 'https://example.com')).toBe(true);
  });

  it('refuses app paths naming another host', () => {
    expect(AppPathSchema.safeParse('/templates/document.docx').success).toBe(true);
    expect(AppPathSchema.safeParse('//internal-host/x').success).toBe(false);
  });

  it('detects loopback urls', () => {
    expect(isLoopbackUrl('http://localhost:4100')).toBe(true);
    expect(isLoopbackUrl('http://127.0.0.1')).toBe(true);
    expect(isLoopbackUrl('http://drive.localhost:8080')).toBe(true);
    expect(isLoopbackUrl('http://example.com')).toBe(false);
  });
});

describe('AppManifestSchema', () => {
  it('accepts a valid manifest', () => {
    expect(AppManifestSchema.parse(manifest)).toEqual(manifest);
  });

  it('rejects administration permissions', () => {
    expect(
      AppManifestSchema.safeParse({ ...manifest, permissions: ['admin:apps:write'] }).success,
    ).toBe(false);
  });

  it('rejects unknown permissions and bad ids', () => {
    expect(AppManifestSchema.safeParse({ ...manifest, permissions: ['admin:all'] }).success).toBe(
      false,
    );
    expect(AppManifestSchema.safeParse({ ...manifest, id: 'Bad Id' }).success).toBe(false);
  });

  it('rejects permissions and provided types it does not declare', () => {
    const valid = (change: Partial<AppManifest>) =>
      AppManifestSchema.safeParse({ ...manifest, ...change }).success;
    expect(valid({ permissions: ['drive.item:read'] })).toBe(false);
    expect(valid({ permissions: ['notes.note:delete'] })).toBe(false);
    expect(valid({ provides: { 'drive.item': { operations: ['list', 'read'] } } })).toBe(false);
    expect(valid({ provides: { 'notes.note': { operations: ['list'] } } })).toBe(false);
    expect(valid({ provides: { 'notes.note': { operations: ['list', 'read', 'delete'] } } })).toBe(
      false,
    );
  });

  it('names and pictures a provided type its own way, and only a provided type', () => {
    const valid = (providers: AppManifest['providers']) =>
      AppManifestSchema.safeParse({ ...manifest, providers }).success;
    expect(valid({ 'notes.note': { name: 'Google Notes', icon: '/icons/notes.svg' } })).toBe(true);
    expect(valid({ 'notes.note': { name: 'Google Notes' } })).toBe(true);
    expect(valid({ 'notes.note': {} })).toBe(false);
    expect(valid({ 'notes.note': { icon: '//elsewhere/notes.svg' } })).toBe(false);
    expect(valid({ 'drive.item': { name: 'Google Drive' } })).toBe(false);
  });

  it('refuses a private key, so none is ever published', () => {
    const [key] = manifest.jwks.keys;
    const withPrivateKey = { ...manifest, jwks: { keys: [{ ...key, d: 'secret' }] } };
    expect(AppManifestSchema.safeParse(withPrivateKey).success).toBe(false);
  });

  it('refuses unknown fields', () => {
    expect(AppManifestSchema.safeParse({ ...manifest, extra: true }).success).toBe(false);
  });

  it('accepts permissions on every type, with no type declared', () => {
    const anyType = { ...manifest, permissions: ['account:read', '*:read', '*:write'], types: [] };
    expect(AppManifestSchema.safeParse({ ...anyType, provides: {} }).success).toBe(true);
  });

  it('lets a permission on every type cover what a handled action needs', () => {
    const handling = {
      ...manifest,
      permissions: ['*:read'],
      kinds: { 'notes.note': [{ kind: 'memo', icon: '/memo.svg' }] },
      handles: { 'notes.note': { open: ['memo'] } },
      types: [
        {
          ...noteType,
          kinds: ['memo'],
          actions: { open: { permission: 'read', target: 'page' as const } },
          messages: {
            en: { ...noteType.messages.en, kinds: { memo: 'Memo' }, actions: { open: 'Open' } },
          },
        },
      ],
    };
    expect(AppManifestSchema.safeParse(handling).success).toBe(true);
  });

  it('offers an assistant page on the app itself', () => {
    const valid = (embed: string) =>
      AppManifestSchema.safeParse({ ...manifest, assistant: { embed } }).success;
    expect(valid('/embed')).toBe(true);
    expect(valid('//elsewhere.test/embed')).toBe(false);
    expect(valid('https://elsewhere.test/embed')).toBe(false);
  });
});

describe('manifestProblems', () => {
  const problems = (change: Record<string, unknown>) =>
    manifestProblems({ ...manifest, ...change } as Parameters<typeof manifestProblems>[0]);
  const child = { ...noteType, id: 'notes.attachment', parent: 'notes.note' };

  it('finds none in a consistent manifest', () => {
    expect(problems({})).toEqual([]);
  });

  it('finds a type declared twice, and a parent that is not declared', () => {
    expect(problems({ types: [noteType, noteType] })).toContain('A type is declared twice.');
    expect(problems({ types: [child], provides: {}, permissions: [] })).toEqual([
      '`notes.attachment` lives in `notes.note`, which is not declared.',
    ]);
  });

  it('wants a provided type’s parent provided too, and the required operations served', () => {
    const provides = { 'notes.attachment': { operations: ['list', 'read'] } };
    expect(problems({ types: [noteType, child], provides })).toContain(
      'Providing `notes.attachment` is providing `notes.note` too.',
    );
    expect(problems({ provides: { 'notes.note': { operations: ['list'] } } })).toContain(
      'Providing `notes.note` is serving `read`.',
    );
  });

  it('finds handled actions that are unknown, not permitted or whose kind is unsupported', () => {
    const typed = {
      ...noteType,
      kinds: ['memo'],
      actions: { open: { permission: 'write', target: 'page' } },
    };
    const found = problems({
      types: [typed],
      permissions: ['account:read', 'notes.note:read'],
      kinds: { 'notes.note': [] },
      handles: { 'notes.note': { open: ['memo'], print: ['memo'] } },
    });
    expect(found).toEqual([
      'Handling `open` on `notes.note` needs `notes.note:write`.',
      'Handling `open` for `memo` needs supporting that kind (`kinds`).',
      '`print` is not an action of `notes.note`.',
    ]);
  });

  it('finds a provider presentation for a type that is not provided', () => {
    expect(problems({ providers: { 'drive.item': { name: 'Drive' } } })).toEqual([
      '`drive.item` has a provider name or icon but is not provided.',
    ]);
  });
});
