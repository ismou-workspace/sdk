import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MiniMonth } from '../../src/components/mini-month.tsx';

afterEach(cleanup);

const DECEMBER = new Date(2026, 11, 15);

function dayButtons() {
  return screen.getAllByRole('button').filter((button) => button.hasAttribute('aria-pressed'));
}

describe('MiniMonth', () => {
  it('shows six weeks starting on the chosen weekday, the neighbouring days included', () => {
    const { unmount } = render(
      <MiniMonth month={DECEMBER} onMonthChange={() => {}} onSelect={() => {}} />,
    );
    // 1 December 2026 is a Tuesday: a Monday start opens on Monday 30 November.
    expect(dayButtons()).toHaveLength(42);
    expect(dayButtons()[0]?.getAttribute('aria-label')).toBe('Monday, November 30, 2026');
    unmount();

    render(
      <MiniMonth month={DECEMBER} weekStartsOn={0} onMonthChange={() => {}} onSelect={() => {}} />,
    );
    expect(dayButtons()[0]?.getAttribute('aria-label')).toBe('Sunday, November 29, 2026');
  });

  it('marks the selected day, picks days and steps to the neighbouring months', () => {
    const onSelect = vi.fn();
    const onMonthChange = vi.fn();
    render(
      <MiniMonth
        month={DECEMBER}
        selected={new Date(2026, 11, 24)}
        onMonthChange={onMonthChange}
        onSelect={onSelect}
      />,
    );

    expect(
      dayButtons()
        .filter((button) => button.getAttribute('aria-pressed') === 'true')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Thursday, December 24, 2026']);
    fireEvent.click(screen.getByRole('button', { name: 'Friday, December 25, 2026' }));
    expect(onSelect.mock.calls[0]?.[0]).toEqual(new Date(2026, 11, 25));
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(onMonthChange.mock.calls[0]?.[0]).toEqual(new Date(2027, 0, 15));
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(onMonthChange.mock.calls[1]?.[0]).toEqual(new Date(2026, 10, 15));
  });
});
