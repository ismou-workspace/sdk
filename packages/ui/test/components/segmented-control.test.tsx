import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { SegmentedControl } from '../../src/components/segmented-control.tsx';

afterEach(cleanup);

const OPTIONS = [
  { value: 'list', label: 'List' },
  { value: 'cards', label: 'Cards' },
] as const;

function Layout() {
  const [value, setValue] = useState<'list' | 'cards'>('list');
  return (
    <SegmentedControl label="Layout" value={value} onValueChange={setValue} options={OPTIONS} />
  );
}

describe('SegmentedControl', () => {
  it('raises the chosen option on a white pill over a muted track, never a dark one', () => {
    const { container } = render(<Layout />);

    const track = container.querySelector('[data-slot="segmented-control"]') as HTMLElement;
    expect(track.className).toContain('bg-muted');
    expect(track.className).toContain('p-1');
    const pill = container.querySelector('[data-slot="segmented-control-indicator"]');
    expect(pill?.className).toContain('bg-panel');
    for (const item of screen.getAllByRole('radio')) {
      expect(item.className).not.toContain('bg-foreground');
    }
  });

  it('moves the choice, its pill following', () => {
    render(<Layout />);

    fireEvent.click(screen.getByRole('radio', { name: 'Cards' }));

    expect(screen.getByRole('radio', { name: 'Cards' }).getAttribute('data-state')).toBe('on');
    expect(screen.getByRole('radio', { name: 'List' }).getAttribute('data-state')).toBe('off');
  });
});
