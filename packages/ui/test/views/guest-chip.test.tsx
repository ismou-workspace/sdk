import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Event } from '../../src/views/event.tsx';
import { GuestChip } from '../../src/views/guest-chip.tsx';
import { MonthGrid } from '../../src/views/month-grid.tsx';

afterEach(cleanup);

describe('GuestChip', () => {
  it('says the answer, and nothing for someone not asked', () => {
    const { rerender } = render(<GuestChip name="Sacha" answer="tentative" />);
    expect(screen.getByRole('img', { name: 'Maybe' })).toBeDefined();
    rerender(<GuestChip name="Sacha" answer={null} />);
    expect(screen.queryByRole('img', { name: 'Maybe' })).toBeNull();
  });

  it('opens who they are, and takes them off', () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    render(<GuestChip name="Sacha" onOpen={onOpen} onRemove={onRemove} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sacha' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Sacha' }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onRemove).toHaveBeenCalledOnce();
  });
});

describe('an invitation in a calendar', () => {
  it('says in words that it waits for an answer or was refused', () => {
    render(<Event title="Vet" tint="lilac" state="pending" onOpen={() => {}} />);
    expect(screen.getByRole('button').textContent).toBe('VetTo answer');
    const day = new Date(2026, 7, 27);
    render(
      <MonthGrid
        days={[day]}
        month={7}
        today={day}
        moments={() => [{ id: 'a', title: 'Fair', tint: 'coral', state: 'declined' }]}
        onOpen={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /Fair \(Declined\)/ })).toBeDefined();
  });
});
