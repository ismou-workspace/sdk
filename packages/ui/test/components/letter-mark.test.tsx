import { cleanup, fireEvent, render } from '@testing-library/react';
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

  it('shows its picture once loaded, the letter for another until it loads, or if it fails', () => {
    const { container, rerender } = render(<LetterMark name="GitHub" src="blob:one" />);
    const image = () => container.querySelector('img') as HTMLImageElement;
    expect(container.textContent).toBe('G');
    expect(image().className).toContain('hidden');

    fireEvent.load(image());
    expect(container.textContent).toBe('');
    expect(image().className).not.toContain('hidden');

    rerender(<LetterMark name="GitHub" src="blob:two" />);
    expect(container.textContent).toBe('G');
    fireEvent.error(image());
    expect(container.textContent).toBe('G');
    expect(container.querySelector('img')).toBeNull();

    // Back to the first picture, already loaded once: from the letter again until it says so.
    rerender(<LetterMark name="GitHub" src="blob:one" />);
    fireEvent.load(image());
    expect(container.textContent).toBe('');
  });
});
