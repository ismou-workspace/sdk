import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOLD_MS } from '../../src/views/tile.tsx';
import { Wall, type WallItem } from '../../src/views/wall.tsx';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const onOpen = vi.fn();
const onPick = vi.fn();
const item: WallItem = {
  id: 'a',
  name: 'Beach.jpg',
  ratio: 1,
  image: 'beach.jpg',
  onOpen,
  href: '/?open=a',
  tile: { 'data-selectable-id': 'a' },
  selection: { picked: false, choosing: false, onPick },
  actions: [{ id: 'rename', label: 'Rename' }],
};

const draw = () => {
  vi.clearAllMocks();
  render(<Wall items={[item]} />);
  return screen.getByRole('link', { name: 'Beach.jpg' });
};

describe('a tile', () => {
  it('is a link the browser may take elsewhere', () => {
    const link = draw();
    expect(link.getAttribute('href')).toBe('/?open=a');
    fireEvent.click(link, { ctrlKey: true });
    expect(onOpen).not.toHaveBeenCalled();
    expect(onPick).not.toHaveBeenCalled();
  });

  it('picks with Space and with a finger that rests', () => {
    vi.useFakeTimers();
    const link = draw();
    fireEvent.keyDown(link, { key: ' ' });
    expect(onPick).toHaveBeenCalledTimes(1);
    fireEvent.pointerDown(link, { pointerType: 'touch' });
    vi.advanceTimersByTime(HOLD_MS);
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it('opens its actions on a right click, and takes the attributes given', () => {
    const link = draw();
    expect(link.closest('li')?.getAttribute('data-selectable-id')).toBe('a');
    fireEvent.contextMenu(link);
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeDefined();
  });
});
