import { describe, expect, it } from 'vitest';
import { assistantEmbedSrc, assistantHostColor } from '../src/assistant/assistant-color.ts';

describe('the assistant embed colour', () => {
  it('tells the embed the app’s primary colour, blue when it names none of the palette', () => {
    expect(assistantEmbedSrc('https://ismou.test/artemis/embed', 'green')).toBe(
      'https://ismou.test/artemis/embed?color=green',
    );
    expect(assistantEmbedSrc('https://ismou.test/artemis/embed?a=1', undefined)).toBe(
      'https://ismou.test/artemis/embed?a=1&color=blue',
    );
    expect(assistantEmbedSrc('https://ismou.test/artemis/embed', 'url(evil)')).toBe(
      'https://ismou.test/artemis/embed?color=blue',
    );
  });

  it('takes only a palette colour from the embed’s URL', () => {
    expect(assistantHostColor('?color=orange')).toBe('orange');
    expect(assistantHostColor('?color=%23ff0000')).toBeUndefined();
    expect(assistantHostColor('?color=constructor')).toBeUndefined();
    expect(assistantHostColor('')).toBeUndefined();
  });
});
