import { describe, expect, it } from 'vitest';
import {
  SettingsActionSchema,
  SettingsBlockSchema,
  SettingsFieldSchema,
  SettingsOverviewSchema,
  SettingsPageSchema,
  settingsWhenHolds,
} from '../src/settings.ts';
import { SettingsFrameMessageSchema, SettingsHostMessageSchema } from '../src/settings-frame.ts';
import examples from './support/settings-examples.json' with { type: 'json' };

describe('the examples of settings.md', () => {
  it('parse as they are', () => {
    expect(SettingsOverviewSchema.parse(examples.overview)).toEqual(examples.overview);
    expect(SettingsPageSchema.parse(examples.page)).toEqual(examples.page);
  });
});

describe('a piece this vocabulary lacks', () => {
  const info = { kind: 'info', id: 'a', label: 'A', value: 'b' };

  it('becomes its fallback, or `unsupported`', () => {
    expect(SettingsFieldSchema.parse({ kind: 'slider', id: 'a', fallback: info })).toEqual(info);
    expect(SettingsFieldSchema.parse({ kind: 'slider', id: 'a' })).toEqual({
      kind: 'unsupported',
      id: 'a',
    });
    expect(SettingsBlockSchema.parse({ block: 'chart' })).toEqual({ block: 'unsupported' });
    expect(
      SettingsBlockSchema.parse({
        block: 'chart',
        fallback: { block: 'more', label: 'M', blocks: [] },
      }),
    ).toEqual({ block: 'more', label: 'M', blocks: [] });
  });

  it('is not a known piece badly formed', () => {
    expect(SettingsFieldSchema.safeParse({ kind: 'toggle', id: 'a', label: 'A' }).success).toBe(
      false,
    );
  });
});

describe('a field of kind `app`', () => {
  it('lists the providers of a type or the handlers of an action, then the app’s own', () => {
    const field = {
      kind: 'app',
      id: 'save-to',
      label: 'Save attachments to',
      from: { provides: 'drive.item' },
      value: null,
      options: [{ value: 'download', label: 'Download' }],
    };
    expect(SettingsFieldSchema.parse(field)).toEqual(field);
    const handles = { handles: { type: 'drive.item', action: 'open', kind: 'document' } };
    expect(SettingsFieldSchema.safeParse({ ...field, from: handles }).success).toBe(true);
    expect(SettingsFieldSchema.safeParse({ ...field, from: {} }).success).toBe(false);
  });
});

describe('an action', () => {
  it('answers with one thing, and a link only leads somewhere', () => {
    const action = { id: 'go', label: 'Go', to: { page: 'main' } };
    expect(SettingsActionSchema.safeParse(action).success).toBe(true);
    expect(SettingsActionSchema.safeParse({ ...action, password: true }).success).toBe(false);
    const form = { blocks: [], submit: 'Save' };
    expect(SettingsActionSchema.safeParse({ ...action, form }).success).toBe(false);
  });
});

describe('settingsWhenHolds', () => {
  it('reads all and any, a missing value as null', () => {
    const when = { field: 'mode', in: ['on', null] };
    expect(settingsWhenHolds(undefined, {})).toBe(true);
    expect(settingsWhenHolds(when, {})).toBe(true);
    expect(settingsWhenHolds(when, { mode: 'off' })).toBe(false);
    expect(settingsWhenHolds({ all: [when, { field: 'b', in: [true] }] }, { b: false })).toBe(
      false,
    );
    expect(settingsWhenHolds({ any: [when, { field: 'b', in: [true] }] }, { b: false })).toBe(true);
  });
});

describe('the settings frame', () => {
  const envelope = { channel: 'ismou-settings', version: 1 };

  it('takes each side’s messages, of this version', () => {
    expect(SettingsFrameMessageSchema.safeParse({ ...envelope, type: 'ready' }).success).toBe(true);
    expect(
      SettingsHostMessageSchema.safeParse({ ...envelope, type: 'hello', page: null }).success,
    ).toBe(true);
    expect(
      SettingsFrameMessageSchema.safeParse({ ...envelope, version: 2, type: 'ready' }).success,
    ).toBe(false);
  });
});
