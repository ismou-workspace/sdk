import { XIcon } from '@phosphor-icons/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SelectionBar } from '../../src/act/selection-bar.tsx';

afterEach(cleanup);

const actions = ['Share', 'Move', 'Trash', 'Archive', 'Download'].map((label) => ({
  id: label,
  label,
  icon: XIcon,
  onAct: vi.fn(),
}));

describe('SelectionBar', () => {
  it('shows four actions and keeps the rest behind three dots', () => {
    render(<SelectionBar count={2} actions={actions} onDone={vi.fn()} />);
    expect(screen.getByText('2 selected')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Archive' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
    expect(screen.getByRole('button', { name: 'More actions' })).toBeTruthy();
  });

  it('says the words on a desk, and only the number on a phone', () => {
    render(<SelectionBar count={2} actions={[]} onDone={vi.fn()} />);
    expect(screen.getByText('2 selected').className).toContain('phone:hidden');
    expect(screen.getByText('2', { selector: 'span' }).className).toContain('phone:inline');
  });

  it('selects everything with its first action', () => {
    const onSelectAll = vi.fn();
    render(
      <SelectionBar
        count={1}
        actions={actions.slice(0, 1)}
        onSelectAll={onSelectAll}
        onDone={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
    expect(onSelectAll).toHaveBeenCalledOnce();
  });

  it('keeps Ask Artemis behind the three dots, never beside them', () => {
    const onAskArtemis = vi.fn();
    render(
      <SelectionBar
        count={1}
        actions={actions.slice(0, 2)}
        onAskArtemis={onAskArtemis}
        onDone={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Ask Artemis' })).toBeNull();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'More actions' }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Ask Artemis' }));
    expect(onAskArtemis).toHaveBeenCalledOnce();
  });

  it('runs an action, and closes on Done or Escape', () => {
    const onDone = vi.fn();
    render(<SelectionBar count={1} actions={actions.slice(0, 2)} onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(actions[0]?.onAct).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('keeps an action that can’t apply in its place, named with why', () => {
    const onAct = vi.fn();
    render(
      <SelectionBar
        count={1}
        actions={[{ id: 'a', label: 'Archive', off: 'View only', onAct }]}
        onDone={vi.fn()}
      />,
    );
    const button = screen.getByRole('button', { name: 'Archive. View only' });
    expect(button.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(button);
    expect(onAct).toHaveBeenCalledOnce();
  });
});
