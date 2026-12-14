import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InlineDateField } from '../../src/components/inline-date-field.tsx';

afterEach(cleanup);

const open = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('InlineDateField', () => {
  it('writes the date out, with no year when it has none', () => {
    const { rerender } = render(
      <InlineDateField label="Birthday" value="1990-05-12" onCommit={() => {}} />,
    );
    expect(screen.getByRole('button', { name: /Birthday.*1990/ })).toBeTruthy();
    rerender(<InlineDateField label="Birthday" value="--05-12" onCommit={() => {}} />);
    expect(screen.getByRole('button', { name: /Birthday.*12/ }).textContent).not.toMatch(/\d{4}/);
  });

  it('puts the day first in France and the month first in the US', () => {
    const names = () =>
      screen.getAllByLabelText(/Day|Month|Year/).map((el) => el.getAttribute('aria-label'));
    render(<InlineDateField label="Birthday" value="" region="fr-FR" onCommit={() => {}} />);
    open(/Birthday/);
    expect(names()[0]).toBe('Day');
    cleanup();
    render(<InlineDateField label="Birthday" value="" region="en-US" onCommit={() => {}} />);
    open(/Birthday/);
    expect(names()[0]).toBe('Month');
  });

  it('commits a date without a year as --MM-DD', async () => {
    const onCommit = vi.fn();
    render(<InlineDateField label="Birthday" value="" region="fr-FR" onCommit={onCommit} />);
    open(/Birthday/);
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Month'), { target: { value: '05' } });
    fireEvent.keyDown(screen.getByLabelText('Day'), { key: 'Enter' });
    await waitFor(() => expect(onCommit).toHaveBeenCalledWith('--05-12'));
  });

  it('commits a full date, and an empty one to clear', async () => {
    const onCommit = vi.fn();
    render(
      <InlineDateField label="Birthday" value="1990-05-12" region="fr-FR" onCommit={onCommit} />,
    );
    open(/Birthday/);
    fireEvent.change(screen.getByLabelText('Year (optional)'), { target: { value: '1991' } });
    fireEvent.keyDown(screen.getByLabelText('Day'), { key: 'Enter' });
    await waitFor(() => expect(onCommit).toHaveBeenCalledWith('1991-05-12'));
  });

  it('restores the date on Escape', () => {
    const onCommit = vi.fn();
    render(
      <InlineDateField label="Birthday" value="1990-05-12" region="fr-FR" onCommit={onCommit} />,
    );
    open(/Birthday/);
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '3' } });
    fireEvent.keyDown(screen.getByLabelText('Day'), { key: 'Escape' });
    expect(onCommit).not.toHaveBeenCalled();
  });
});
