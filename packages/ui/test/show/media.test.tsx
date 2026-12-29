import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Media } from '../../src/show/media.tsx';

describe('Media', () => {
  it('draws a document’s page on its tint, at a third, as a list row shows it', () => {
    const { container } = render(<Media kind="document" page={<b>Lease</b>} />);
    expect(screen.getByText('Lease')).toBeTruthy();
    expect(container.querySelector('[data-free-corners]')?.className).toContain('bg-tint-soft');
  });

  it('draws a film’s still with a play mark over it', () => {
    const { container } = render(<Media image="/still.jpg" film />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/still.jpg');
    expect(container.querySelector('span.bg-ink\\/30')).not.toBeNull();
  });
});
