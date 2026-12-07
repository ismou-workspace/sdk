import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FloatingCard } from '../../src/components/floating-card.tsx';

afterEach(cleanup);

describe('FloatingCard', () => {
  it('closes from its corner when it may be closed', () => {
    const onClose = vi.fn();
    render(
      <FloatingCard
        title="Artemis"
        actions={<button type="button">New conversation</button>}
        onClose={onClose}
      >
        <p>The answer</p>
      </FloatingCard>,
    );

    expect(screen.getByText('The answer')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New conversation' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('stays until it is done without onClose', () => {
    render(
      <FloatingCard>
        <p>Allow the change?</p>
      </FloatingCard>,
    );

    expect(screen.queryByRole('button')).toBeNull();
  });
});
