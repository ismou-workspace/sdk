import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Menu } from '../../src/act/menu.tsx';
import type { MenuItem } from '../../src/lib/types.ts';

afterEach(cleanup);

const items: MenuItem[] = [
  { id: 'open', label: 'Open', onSelect: vi.fn() },
  'line',
  { id: 'move', label: 'Move to', items: [{ id: 'house', label: 'House' }] },
  { id: 'kept', label: 'Delete', disabled: 'Read only' },
];

const open = (props: { search?: boolean } = {}) =>
  render(<Menu open items={items} trigger={<button type="button">More</button>} {...props} />);

describe('Menu', () => {
  it('draws a colour dot in place of the icon of a line', () => {
    const { container } = open();
    expect(container.querySelector('[data-tint]')).toBeNull();
    cleanup();
    render(
      <Menu
        open
        items={[{ id: 'work', label: 'Work', checked: true, dot: 'lilac' }]}
        trigger={<button type="button">More</button>}
      />,
    );
    expect(document.querySelector('[data-tint="lilac"]')).not.toBeNull();
  });

  it('lists its actions and says why one cannot be done', () => {
    open();
    const kept = screen.getByRole('menuitem', { name: /Delete/ });
    expect(kept.textContent).toContain('Read only');
    expect(kept.getAttribute('aria-disabled')).toBe('true');
  });

  it('runs the action chosen', () => {
    const onSelect = vi.fn();
    render(
      <Menu
        open
        items={[{ id: 'open', label: 'Open', onSelect }]}
        trigger={<button type="button">More</button>}
      />,
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'Open' }));
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('opens a list in place and goes back with the left arrow', () => {
    open();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Move to' }));
    const house = screen.getByRole('menuitem', { name: 'House' });
    expect(screen.queryByRole('menuitem', { name: 'Open' })).toBeNull();
    fireEvent.keyDown(house, { key: 'ArrowLeft' });
    expect(screen.getByRole('menuitem', { name: 'Open' })).toBeTruthy();
  });

  it('narrows its lines as one searches, accents aside', () => {
    open({ search: true });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), {
      target: { value: 'opén' },
    });
    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
  });
});
