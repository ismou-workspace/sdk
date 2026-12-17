import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContextMenu, type ContextMenuAction } from '../../src/components/context-menu.tsx';

afterEach(cleanup);

function renderBubble(actions: ContextMenuAction[], onOpen?: () => void) {
  render(
    <ContextMenu label="Actions for this answer" actions={actions} onOpen={onOpen}>
      <button type="button">An answer</button>
    </ContextMenu>,
  );
}

describe('ContextMenu', () => {
  it('opens on a right-click of its element, listing its actions in order', async () => {
    const onCopy = vi.fn();
    const onRegenerate = vi.fn();
    renderBubble([
      { id: 'copy', label: 'Copy full answer', onSelect: onCopy },
      { id: 'regenerate', label: 'Regenerate', onSelect: onRegenerate },
    ]);

    fireEvent.contextMenu(screen.getByText('An answer'));

    const menu = await screen.findByRole('menu', { name: 'Actions for this answer' });
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Copy full answer', 'Regenerate']);
    fireEvent.click(items[0] as HTMLElement);
    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  it('runs what the menu asks, and says it is opened', async () => {
    const onOpen = vi.fn();
    const onRegenerate = vi.fn();
    renderBubble([{ id: 'regenerate', label: 'Regenerate', onSelect: onRegenerate }], onOpen);

    fireEvent.contextMenu(screen.getByText('An answer'));
    const menu = await screen.findByRole('menu', { name: 'Actions for this answer' });
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Regenerate' }));

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it('disables an action that cannot be done now', async () => {
    renderBubble([{ id: 'regenerate', label: 'Regenerate', disabled: true, onSelect: vi.fn() }]);

    fireEvent.contextMenu(screen.getByText('An answer'));
    const menu = await screen.findByRole('menu', { name: 'Actions for this answer' });
    expect(
      within(menu).getByRole('menuitem', { name: 'Regenerate' }).hasAttribute('data-disabled'),
    ).toBe(true);
  });

  it('keeps its element, not remounted, when its first action comes', () => {
    const answer = (actions: ContextMenuAction[]) => (
      <ContextMenu label="Actions for this answer" actions={actions}>
        <div>An answer</div>
      </ContextMenu>
    );
    const { rerender } = render(answer([]));
    const before = screen.getByText('An answer');

    rerender(answer([{ id: 'copy', label: 'Copy', onSelect: vi.fn() }]));

    expect(screen.getByText('An answer')).toBe(before);
  });

  it('offers nothing when there is nothing to offer', () => {
    render(
      <ContextMenu label="Actions for this answer" actions={[]}>
        <div>An answer</div>
      </ContextMenu>,
    );

    fireEvent.contextMenu(screen.getByText('An answer'));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByText('An answer')).toBeTruthy();
  });
});
