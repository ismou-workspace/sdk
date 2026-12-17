import { describe, expect, it } from 'vitest';
import { capitalize, resolveMessages, translate, untranslated } from '../src/messages.ts';

const en = {
  title: 'Files',
  count: (n: number) => (n === 1 ? '1 file' : `${n} files`),
  dialog: { cancel: 'Cancel', confirm: 'Delete' },
};

describe('messages', () => {
  it('translates what a language has, at every depth, and keeps English for the rest', () => {
    const fr = translate(en, { title: 'Fichiers', dialog: { cancel: 'Annuler' } });

    expect(fr.title).toBe('Fichiers');
    expect(fr.dialog).toEqual({ cancel: 'Annuler', confirm: 'Delete' });
    expect(fr.count(2)).toBe('2 files');
  });

  it('keeps the original where a translation is explicitly undefined, and does not mutate it', () => {
    const fr = translate(en, { title: undefined, dialog: { cancel: 'Annuler' } });

    expect(fr.title).toBe('Files');
    expect(en.dialog.cancel).toBe('Cancel');
  });

  it('resolves every language, English as given', () => {
    const resolved = resolveMessages({ en, fr: { count: (n: number) => `${n} fichier(s)` } });

    expect(resolved.en).toBe(en);
    expect(resolved.fr.count(3)).toBe('3 fichier(s)');
    expect(resolved.fr.title).toBe('Files');
  });

  it('lists what a language leaves untranslated', () => {
    expect(untranslated(en, { title: 'Fichiers', dialog: { cancel: 'Annuler' } })).toEqual([
      'count',
      'dialog.confirm',
    ]);
  });
});

describe('capitalize', () => {
  it('starts a text with a capital, the rest kept', () => {
    expect(capitalize('décembre 2026', 'fr')).toBe('Décembre 2026');
    expect(capitalize('jeudi 3 décembre', 'fr')).toBe('Jeudi 3 décembre');
    expect(capitalize('', 'en')).toBe('');
  });
});
