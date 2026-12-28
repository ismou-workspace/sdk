import { describe, expect, it } from 'vitest';
import {
  BAR_LIMITS,
  type BarEmbedMessage,
  type BarHostMessage,
  barMessage,
  embedTrustsHello,
  hostTrusts,
  parseEmbedMessage,
  parseHostMessage,
} from '../src/bar.ts';

const command = { name: 'empty_trash', icon: 'trash', label: 'Empty the trash', keywords: [] };
const context = {
  title: 'My drive',
  entities: [],
  actions: [],
  commands: [command],
  localSearch: false,
};
const entity = {
  type: 'drive.item',
  providerId: 'drive',
  ownerId: 'o',
  id: 'i',
  via: null,
  title: 'Plan',
  selected: true,
};
const host = { appId: 'drive', name: 'Drive', url: 'https://drive.ismou.test' };

const fromHost = [
  barMessage<BarHostMessage>({ type: 'hello', host, title: 'My drive' }),
  barMessage<BarHostMessage>({ type: 'context', context }),
  barMessage<BarHostMessage>({ type: 'open', mode: 'ask', text: 'boat', attach: [entity] }),
  barMessage<BarHostMessage>({
    type: 'action-result',
    callId: '1',
    ok: true,
    output: {},
    label: 'Went to 14 October',
    undo: { action: 'show_date', input: { date: 'today' } },
  }),
  barMessage<BarHostMessage>({ type: 'action-result', callId: '1', ok: false, error: 'No.' }),
  barMessage<BarHostMessage>({
    type: 'local-results',
    callId: '1',
    locked: false,
    results: [{ title: 'Bank', subtitle: null, icon: 'key', path: '/items/1' }],
  }),
];

const fromEmbed = [
  barMessage<BarEmbedMessage>({ type: 'ready' }),
  barMessage<BarEmbedMessage>({ type: 'run-action', callId: '1', action: 'show', input: {} }),
  barMessage<BarEmbedMessage>({ type: 'run-command', callId: '1', command: 'add', text: 'x' }),
  barMessage<BarEmbedMessage>({ type: 'local-search', callId: '1', query: 'bank' }),
  barMessage<BarEmbedMessage>({ type: 'navigate', path: '/folders/1?sort=name' }),
  barMessage<BarEmbedMessage>({ type: 'close' }),
];

describe('the messages of the bar bridge', () => {
  it('pass from the host, and from the embed, each its own way', () => {
    for (const message of fromHost) {
      expect(parseHostMessage(message)).toEqual(message);
      expect(parseEmbedMessage(message)).toBeUndefined();
    }
    for (const message of fromEmbed) {
      expect(parseEmbedMessage(message)).toEqual(message);
      expect(parseHostMessage(message)).toBeUndefined();
    }
  });

  it('are dropped on another version or channel', () => {
    const [ready] = fromEmbed;
    expect(parseEmbedMessage({ ...ready, version: 2 })).toBeUndefined();
    expect(parseEmbedMessage({ ...ready, channel: 'other' })).toBeUndefined();
  });

  it('are dropped past their sizes', () => {
    const tooLarge = barMessage<BarEmbedMessage>({
      type: 'run-action',
      callId: '1',
      action: 'show',
      input: 'x'.repeat(BAR_LIMITS.valueBytes),
    });
    expect(parseEmbedMessage(tooLarge)).toBeUndefined();
  });

  it('never lead off the host app', () => {
    for (const path of ['//evil.test', 'https://evil.test', '/a\\b']) {
      expect(parseEmbedMessage(barMessage({ type: 'navigate', path }))).toBeUndefined();
    }
  });

  it('refuse two commands of one name', () => {
    const doubled = { ...context, commands: [command, command] };
    expect(parseHostMessage(barMessage({ type: 'context', context: doubled }))).toBeUndefined();
  });
});

describe('trust', () => {
  const entries = [
    { id: 'drive', kind: 'app' as const, url: 'https://drive.ismou.test' },
    { id: 'settings', kind: 'settings' as const, url: 'https://ismou.test/settings' },
  ];
  const trusts = (fromParent: boolean, origin: string, appId: string) =>
    embedTrustsHello({ fromParent, origin, host: { appId }, entries });

  it('takes a hello from an app of the launcher, at its origin, from the parent window', () => {
    expect(trusts(true, 'https://drive.ismou.test', 'drive')).toBe(true);
    expect(trusts(false, 'https://drive.ismou.test', 'drive')).toBe(false);
    expect(trusts(true, 'https://evil.test', 'drive')).toBe(false);
    expect(trusts(true, 'https://drive.ismou.test', 'settings')).toBe(false);
  });

  it('takes what the frame says from the bar’s origin only', () => {
    const barUrl = 'https://ismou.test/bar';
    expect(hostTrusts({ fromFrame: true, origin: 'https://ismou.test', barUrl })).toBe(true);
    expect(hostTrusts({ fromFrame: false, origin: 'https://ismou.test', barUrl })).toBe(false);
    expect(hostTrusts({ fromFrame: true, origin: 'https://evil.test', barUrl })).toBe(false);
  });
});
