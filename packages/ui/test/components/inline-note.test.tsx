import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InlineNote } from '../../src/components/inline-note.tsx';

afterEach(cleanup);

describe('InlineNote', () => {
  it('is a note people dismiss with its close button', () => {
    const onDismiss = vi.fn();
    render(<InlineNote onDismiss={onDismiss}>This conversation is long.</InlineNote>);

    expect(screen.getByRole('note').textContent).toBe('This conversation is long.');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('has no close button when it can stay', () => {
    render(<InlineNote>Worth knowing.</InlineNote>);

    expect(screen.queryByRole('button')).toBeNull();
  });
});
