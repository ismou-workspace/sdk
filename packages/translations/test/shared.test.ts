import { describe, expect, it } from 'vitest';
import { en } from '../src/locales/en.ts';
import { fr } from '../src/locales/fr.ts';
import { type MessageTree, untranslated } from '../src/messages.ts';
import { sharedEn } from '../src/shared/en.ts';
import { sharedFr } from '../src/shared/fr.ts';

describe('the platform’s messages', () => {
  it.each([
    ['shared', sharedEn, sharedFr],
    ['dictionary', en, fr],
  ])('hold the same keys in English and French (%s)', (_name, english, french) => {
    expect(untranslated(english as unknown as MessageTree, french as never)).toEqual([]);
    expect(untranslated(french as unknown as MessageTree, english as never)).toEqual([]);
  });
});
