import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  EntityMenu,
  type EntityMenuAction,
  EntityMenuButton,
} from '../../src/components/entity-menu.tsx';

afterEach(cleanup);

function renderRow(actions: EntityMenuAction[]) {
  render(
    <ul>
      <EntityMenu label="Actions for Ada" actions={actions}>
        <li>
          Ada Lovelace
          <EntityMenuButton />
        </li>
      </EntityMenu>
    </ul>,
  );
}

describe('EntityMenu', () => {
  it('opens on a right-click of the entity, destructive actions last', async () => {
    const onRename = vi.fn();
    renderRow([
      { id: 'delete', label: 'Delete', destructive: true, onSelect: vi.fn() },
      { id: 'rename', label: 'Rename', onSelect: onRename },
    ]);

    fireEvent.contextMenu(screen.getByText('Ada Lovelace'));

    const menu = await screen.findByRole('menu', { name: 'Actions for Ada' });
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Rename', 'Delete']);
    expect(within(menu).getByRole('separator')).toBeDefined();
    fireEvent.click(items[0] as HTMLElement);
    expect(onRename).toHaveBeenCalledTimes(1);
  });

  it('puts what sets the entity aside after the divider, before what destroys it', async () => {
    renderRow([
      { id: 'delete', label: 'Delete', destructive: true, onSelect: vi.fn() },
      { id: 'archive', label: 'Archive', aside: true, onSelect: vi.fn() },
      { id: 'rename', label: 'Rename', onSelect: vi.fn() },
    ]);

    fireEvent.contextMenu(screen.getByText('Ada Lovelace'));

    const menu = await screen.findByRole('menu', { name: 'Actions for Ada' });
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Rename', 'Archive', 'Delete']);
    expect(within(menu).getAllByRole('separator')).toHaveLength(1);
  });

  it('opens the same menu from its "More" button', async () => {
    renderRow([{ id: 'rename', label: 'Rename', onSelect: vi.fn() }]);

    const button = screen.getByRole('button', { name: 'Actions for Ada' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);

    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeDefined();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('lets the menu follow what changes as it opens', async () => {
    function Row() {
      const [picked, setPicked] = React.useState(false);
      return (
        <ul>
          <EntityMenu
            label="Actions for Ada"
            actions={[
              { id: 'act', label: picked ? 'Act on the picked one' : 'Act', onSelect: vi.fn() },
            ]}
            onOpen={() => setPicked(true)}
          >
            <li>Ada Lovelace</li>
          </EntityMenu>
        </ul>
      );
    }
    render(<Row />);

    fireEvent.contextMenu(screen.getByText('Ada Lovelace'));

    expect(await screen.findByRole('menuitem', { name: 'Act on the picked one' })).toBeDefined();
  });

  it('shows a submenu of choices', async () => {
    const onWork = vi.fn();
    renderRow([
      {
        id: 'move',
        label: 'Move to',
        choices: [{ id: 'work', label: 'Work', onSelect: onWork }],
      },
    ]);
    fireEvent.contextMenu(screen.getByText('Ada Lovelace'));

    const moveTo = await screen.findByRole('menuitem', { name: 'Move to' });
    fireEvent.keyDown(moveTo, { key: 'ArrowRight' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Work' }));
    expect(onWork).toHaveBeenCalledTimes(1);
  });

  it('groups choices with their icons', async () => {
    renderRow([
      {
        id: 'new',
        label: 'New',
        choices: [
          { id: 'folder', label: 'Folder', icon: <svg data-testid="folder" />, onSelect: vi.fn() },
          {
            id: 'document',
            label: 'Document',
            icon: <svg data-testid="document" />,
            startsGroup: true,
            onSelect: vi.fn(),
          },
        ],
      },
    ]);
    fireEvent.contextMenu(screen.getByText('Ada Lovelace'));

    fireEvent.keyDown(await screen.findByRole('menuitem', { name: 'New' }), { key: 'ArrowRight' });

    const document = await screen.findByRole('menuitem', { name: 'Document' });
    const submenu = document.closest('[role="menu"]') as HTMLElement;
    expect(within(submenu).getByRole('separator')).toBeDefined();
    expect(within(document).getByTestId('document')).toBeDefined();
  });

  it('leaves an entity without actions with no menu and no button', () => {
    renderRow([]);
    fireEvent.contextMenu(screen.getByText('Ada Lovelace'));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
