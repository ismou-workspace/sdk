import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type EditorCommand,
  EditorCommandMenu,
  EditorSurface,
  EditorToolbar,
  EditorToolbarButton,
} from '../../src/editor/index.ts';

afterEach(cleanup);

const COMMANDS: EditorCommand[] = [
  { id: 'h1', label: 'Heading 1', icon: <svg />, group: 'Text' },
  { id: 'h2', label: 'Heading 2', icon: <svg />, group: 'Text' },
  { id: 'image', label: 'Image', icon: <svg />, description: 'Upload a picture', group: 'Media' },
];

describe('EditorToolbar', () => {
  it('holds toggles that say whether they are on, without taking the focus', () => {
    const onClick = vi.fn();
    render(
      <EditorToolbar aria-label="Format">
        <EditorToolbarButton label="Bold" shortcut="⌘B" icon={<svg />} active onClick={onClick} />
        <EditorToolbarButton label="Link" icon={<svg />} />
      </EditorToolbar>,
    );

    const bold = screen.getByRole('button', { name: 'Bold' });
    expect(screen.getByRole('toolbar', { name: 'Format' })).toBeTruthy();
    expect(bold.getAttribute('aria-pressed')).toBe('true');
    expect(bold.getAttribute('title')).toBe('Bold (⌘B)');
    expect(screen.getByRole('button', { name: 'Link' }).hasAttribute('aria-pressed')).toBe(false);
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    bold.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    fireEvent.click(bold);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('EditorCommandMenu', () => {
  it('lists the commands in their groups, the active one selected', () => {
    const onSelect = vi.fn();
    const onActiveIndexChange = vi.fn();
    render(
      <EditorCommandMenu
        commands={COMMANDS}
        activeIndex={1}
        onSelect={onSelect}
        onActiveIndexChange={onActiveIndexChange}
        label="Insert a block"
        emptyLabel="No block matches"
      />,
    );

    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(screen.getByText('Text')).toBeTruthy();
    expect(screen.getByText('Media')).toBeTruthy();
    expect(screen.getByText('Upload a picture')).toBeTruthy();
    fireEvent.mouseMove(options[2] as HTMLElement);
    expect(onActiveIndexChange).toHaveBeenCalledWith(2);
    fireEvent.click(options[0] as HTMLElement);
    expect(onSelect).toHaveBeenCalledWith(COMMANDS[0]);
  });

  it('says when nothing matches', () => {
    render(
      <EditorCommandMenu
        commands={[]}
        activeIndex={0}
        onSelect={() => {}}
        label="Insert a block"
        emptyLabel="No block matches"
      />,
    );

    expect(screen.getByText('No block matches')).toBeTruthy();
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('EditorSurface', () => {
  it('marks a page that can only be read', () => {
    const { container } = render(<EditorSurface readOnly>text</EditorSurface>);

    expect(
      container.querySelector('[data-slot="editor-surface"]')?.getAttribute('data-readonly'),
    ).toBe('true');
  });
});
