import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { initialOf, LetterMark } from '../../src/components/letter-mark.tsx';

afterEach(cleanup);

describe('LetterMark', () => {
  it('shows the first letter or digit of a name, upper case', () => {
    expect(initialOf('ada lovelace')).toBe('A');
    expect(initialOf('  "Élise" <elise@example.org>')).toBe('É');
    expect(initialOf('42 Support')).toBe('4');
    expect(initialOf('')).toBe('?');
    const { container } = render(<LetterMark name="grace@example.org" />);
    expect(container.textContent).toBe('G');
  });
});
