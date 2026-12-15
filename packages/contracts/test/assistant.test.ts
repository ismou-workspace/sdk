import { describe, expect, it } from 'vitest';
import {
  ASSISTANT_BRIDGE_VERSION,
  ASSISTANT_LIMITS,
  assistantMessage,
  embedTrustsHello,
  hostTrusts,
  originOf,
  type PageContext,
  PageContextSchema,
  parseEmbedMessage,
  parseHostMessage,
} from '../src/assistant.ts';

const context: PageContext = {
  title: 'Week of December 7',
  description: 'The calendar shows the week of December 7, 2026.',
  entities: [
    {
      type: 'calendar.event',
      providerId: 'calendar',
      ownerId: 'account-1',
      id: 'event-1',
      via: null,
      title: 'Lunch',
      selected: true,
    },
  ],
  actions: [
    {
      name: 'show_date',
      description: 'Shows a date.',
      inputSchema: { type: 'object', properties: { date: { type: 'string' } } },
    },
  ],
};

describe('bridge messages', () => {
  it('round-trip with their channel and version', () => {
    const hello = assistantMessage({
      type: 'hello',
      host: { appId: 'calendar', name: 'Calendar', url: 'https://calendar.example.com' },
      title: 'Calendar',
    });
    expect(parseHostMessage(hello)).toEqual(hello);
    expect(parseHostMessage(assistantMessage({ type: 'context', context }))).toBeDefined();
    const run = assistantMessage({
      type: 'run-action',
      callId: 'call-1',
      action: 'show_date',
      input: { date: '2026-12-14' },
    });
    expect(parseEmbedMessage(run)).toEqual(run);
  });

  it('carry an action result: its output, or why it failed', () => {
    const ok = assistantMessage({ type: 'action-result', callId: 'c', ok: true, output: null });
    const failed = assistantMessage({
      type: 'action-result',
      callId: 'c',
      ok: false,
      error: 'No such event on the page.',
    });
    expect(parseHostMessage(ok)).toEqual(ok);
    expect(parseHostMessage(failed)).toEqual(failed);
    expect(parseHostMessage({ ...failed, error: undefined })).toBeUndefined();
  });

  it('drop messages of another channel or version, and anything else', () => {
    const ready = assistantMessage({ type: 'ready' });
    expect(parseEmbedMessage(ready)).toEqual(ready);
    expect(parseEmbedMessage({ ...ready, version: ASSISTANT_BRIDGE_VERSION + 1 })).toBeUndefined();
    expect(parseEmbedMessage({ ...ready, channel: 'other' })).toBeUndefined();
    expect(parseEmbedMessage('ready')).toBeUndefined();
    expect(parseEmbedMessage(assistantMessage({ type: 'open' }))).toBeUndefined();
  });

  it('let the host ask the embed to open its panel, and the embed say it closed', () => {
    const open = assistantMessage({ type: 'open' });
    const close = assistantMessage({ type: 'close' });
    expect(parseHostMessage(open)).toEqual(open);
    expect(parseEmbedMessage(close)).toEqual(close);
    expect(parseEmbedMessage(open)).toBeUndefined();
    expect(parseHostMessage(close)).toBeUndefined();
  });

  it('keep values within their size', () => {
    const large = 'x'.repeat(ASSISTANT_LIMITS.valueBytes);
    const run = assistantMessage({ type: 'run-action', callId: 'c', action: 'a', input: large });
    expect(parseEmbedMessage(run)).toBeUndefined();
  });

  it('no longer size the frame: the embed is the window while open', () => {
    const size = { ...assistantMessage({ type: 'ready' }), type: 'size', height: 56 };
    expect(parseEmbedMessage(size)).toBeUndefined();
  });
});

describe('page context', () => {
  it('accepts what a page shows and offers', () => {
    expect(PageContextSchema.parse(context)).toEqual(context);
  });

  it('refuses too many entities, actions sharing a name, and large schemas', () => {
    const [entity] = context.entities;
    const [action] = context.actions;
    const invalid = (change: Partial<PageContext>) =>
      !PageContextSchema.safeParse({ ...context, ...change }).success;
    expect(invalid({ entities: Array(ASSISTANT_LIMITS.entities + 1).fill(entity) })).toBe(true);
    expect(invalid({ actions: [action, action] as PageContext['actions'] })).toBe(true);
    expect(
      invalid({
        actions: [
          {
            ...action,
            inputSchema: { description: 'x'.repeat(ASSISTANT_LIMITS.inputSchemaBytes) },
          },
        ] as PageContext['actions'],
      }),
    ).toBe(true);
    expect(invalid({ actions: [{ ...action, name: 'Show date' }] as PageContext['actions'] })).toBe(
      true,
    );
  });
});

describe('trust', () => {
  const entries = [
    { id: 'account', kind: 'account' as const, url: 'https://ismou.example.com/account' },
    { id: 'calendar', kind: 'app' as const, url: 'https://ismou.example.com/apps/calendar' },
    { id: 'drive', kind: 'app' as const, url: 'https://drive.example.com' },
  ];

  it('lets the embed trust a hello from its parent, of an app of the launcher', () => {
    const trusts = (fromParent: boolean, origin: string, appId: string) =>
      embedTrustsHello({ fromParent, origin, host: { appId }, entries });
    expect(trusts(true, 'https://drive.example.com', 'drive')).toBe(true);
    expect(trusts(true, 'https://ismou.example.com', 'calendar')).toBe(true);
    expect(trusts(false, 'https://drive.example.com', 'drive')).toBe(false);
    expect(trusts(true, 'https://evil.example.com', 'drive')).toBe(false);
    // Another app's origin, or an entry that is no app.
    expect(trusts(true, 'https://ismou.example.com', 'drive')).toBe(false);
    expect(trusts(true, 'https://ismou.example.com', 'account')).toBe(false);
  });

  it('lets the host trust its frame only, from the embed origin', () => {
    const embedUrl = 'https://artemis.example.com/embed';
    expect(hostTrusts({ fromFrame: true, origin: 'https://artemis.example.com', embedUrl })).toBe(
      true,
    );
    expect(hostTrusts({ fromFrame: false, origin: 'https://artemis.example.com', embedUrl })).toBe(
      false,
    );
    expect(hostTrusts({ fromFrame: true, origin: 'https://evil.example.com', embedUrl })).toBe(
      false,
    );
  });

  it('reads origins, refusing malformed and opaque ones', () => {
    expect(originOf('https://drive.example.com/folder?x=1')).toBe('https://drive.example.com');
    expect(originOf('not a url')).toBeUndefined();
    expect(originOf('data:text/html,hi')).toBeUndefined();
  });
});
