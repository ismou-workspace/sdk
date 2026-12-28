import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toasts } from '../../src/feedback/toasts.tsx';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('Toasts', () => {
  it('leaves after 4 s, or 8 s when it can be undone', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <Toasts toast={{ id: '1', text: 'Saved' }} onDismiss={onDismiss} />,
    );
    wait(4000);
    expect(onDismiss).toHaveBeenCalledOnce();
    rerender(<Toasts toast={{ id: '2', text: 'Gone', onUndo: vi.fn() }} onDismiss={onDismiss} />);
    wait(7999);
    expect(onDismiss).toHaveBeenCalledOnce();
    wait(1);
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it('waits while the pointer is on it, and undoes', () => {
    const onDismiss = vi.fn();
    const onUndo = vi.fn();
    render(<Toasts toast={{ id: '1', text: 'Gone', onUndo }} onDismiss={onDismiss} />);
    fireEvent.pointerEnter(screen.getByText('Gone'));
    wait(20000);
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledOnce();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('stays while the undo is under way, and as long as asked', () => {
    const onDismiss = vi.fn();
    const toast = { id: '1', text: 'Gone', onUndo: vi.fn(), duration: 30_000 };
    const { rerender } = render(<Toasts toast={{ ...toast, busy: true }} onDismiss={onDismiss} />);
    expect(screen.getByRole('button', { name: 'Undo' }).getAttribute('aria-busy')).toBe('true');
    wait(60_000);
    expect(onDismiss).not.toHaveBeenCalled();
    rerender(<Toasts toast={toast} onDismiss={onDismiss} />);
    wait(29_999);
    expect(onDismiss).not.toHaveBeenCalled();
    wait(1);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('offers to try again what failed', () => {
    const onRetry = vi.fn();
    render(<Toasts toast={{ id: '1', text: 'That failed', onRetry }} onDismiss={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('says a failure in the colour of danger', () => {
    render(
      <Toasts toast={{ id: '1', text: 'Didn’t work', onRetry: vi.fn() }} onDismiss={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Try again' }).parentElement?.className).toContain(
      'bg-coral-ink',
    );
  });
});
