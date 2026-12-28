import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimeGrid } from '../../src/views/time-grid.tsx';

afterEach(cleanup);

const monday = new Date(2026, 7, 24);
const event = {
  id: 'vet',
  title: 'Vet',
  tint: 'mint' as const,
  start: new Date(2026, 7, 24, 9),
  end: new Date(2026, 7, 24, 10),
  onOpen: () => {},
};

describe('TimeGrid', () => {
  it('draws the hours asked, and opens a day by its name', () => {
    const onOpenDay = vi.fn();
    const { container } = render(
      <TimeGrid days={[monday]} events={[event]} from={8} to={12} onOpenDay={onOpenDay} />,
    );
    expect(container.querySelector('[data-event="vet"]')).not.toBeNull();
    expect(screen.queryByText('7 AM')).toBeNull();
    expect(screen.getByText('9 AM')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Monday/ }));
    expect(onOpenDay).toHaveBeenCalledWith(monday);
  });
});
