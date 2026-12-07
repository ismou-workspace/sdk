import { CalendarBlankIcon } from '@phosphor-icons/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AttachmentChip } from '../../src/components/attachment-chip.tsx';

afterEach(cleanup);

describe('AttachmentChip', () => {
  it('names a file, opening it in a new tab', () => {
    render(<AttachmentChip name="Plan.pdf" contentType="application/pdf" href="/files/plan" />);

    const link = screen.getByRole('link', { name: 'Plan.pdf' });
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('holds an entity: its own icon, what it is, and a remove button', () => {
    const onRemove = vi.fn();
    const { container } = render(
      <AttachmentChip
        name="Lunch with Ada"
        icon={<CalendarBlankIcon data-testid="kind-icon" />}
        detail="Event"
        onRemove={onRemove}
      />,
    );

    expect(screen.getByTestId('kind-icon')).toBeTruthy();
    expect(container.querySelector('[data-slot="file-type-icon"]')).toBeNull();
    expect(screen.getByText('Event')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Lunch with Ada/ }));
    expect(onRemove).toHaveBeenCalled();
  });
});
