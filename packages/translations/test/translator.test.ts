import {
  ACTIVITY_ACTIONS,
  CORE_PERMISSIONS,
  ENTITY_NAMES,
  SHARE_LEVELS,
} from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '../src/dictionary.ts';
import { createTranslator, detectLocale, formatLocale } from '../src/translator.ts';

describe.each(LOCALES)('%s dictionary', (locale) => {
  const translator = createTranslator(locale);

  it('translates every entity', () => {
    for (const entity of ENTITY_NAMES) {
      expect(translator.entity(entity)).not.toBe('');
      expect(translator.entity(entity, 2)).not.toBe('');
    }
  });

  it('translates every core permission', () => {
    for (const permission of CORE_PERMISSIONS) {
      expect(translator.permissionLabel(permission)).not.toBe('');
      expect(translator.permissionDescription(permission)).not.toBe('');
    }
  });

  it('translates every activity action', () => {
    for (const action of ACTIVITY_ACTIONS) {
      expect(translator.activityActionLabel(action)).not.toBe(action);
    }
  });

  it('translates permissions on every type, whatever their name', () => {
    for (const permission of ['*:read', '*:write', '*:share', '*:delete-occurrence'] as const) {
      expect(translator.anyTypePermissionLabel(permission)).not.toBe('');
      expect(translator.anyTypePermissionDescription(permission)).not.toBe('');
    }
    expect(translator.anyTypePermissionLabel('*:delete-occurrence')).toContain('delete-occurrence');
    expect(translator.anyTypeHeading()).not.toBe('');
  });

  it('shows an unknown activity action as is', () => {
    expect(translator.activityActionLabel('notes:note-pinned')).toBe('notes:note-pinned');
  });

  it('translates every share level', () => {
    for (const level of [...SHARE_LEVELS, 'custom', 'owner'] as const) {
      expect(translator.shareLevelLabel(level)).not.toBe('');
      expect(translator.shareLevelDescription(level)).not.toBe('');
    }
  });
});

describe('createTranslator', () => {
  it('pluralizes entities', () => {
    const translator = createTranslator('fr');
    expect(translator.entity('account')).toBe('Utilisateur');
    expect(translator.entity('account', 3)).toBe('Utilisateurs');
    expect(translator.entity('account', 0)).toBe('Utilisateurs');
  });
});

describe('detectLocale', () => {
  it('matches the language part of a tag', () => {
    expect(detectLocale(['fr-FR', 'en-US'])).toBe('fr');
    expect(detectLocale(['de-DE', 'EN'])).toBe('en');
  });

  it('falls back to english', () => {
    expect(detectLocale(['de', 'ja'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });
});

describe('formatLocale', () => {
  it('writes English dates day first and on 24 hours, other languages as they are', () => {
    expect(formatLocale('en')).toBe('en-GB');
    expect(formatLocale('fr')).toBe('fr');
    const at = new Date(2026, 1, 24, 17, 0);
    const text = new Intl.DateTimeFormat(formatLocale('en'), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(at);
    expect(text).toBe('Tue 24 Feb, 17:00');
  });
});
