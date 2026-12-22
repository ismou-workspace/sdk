import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NameBubble } from '../../src/components/name-bubble.tsx';

afterEach(cleanup);

describe('NameBubble', () => {
  it('names the assistant alone while it does nothing', () => {
    render(<NameBubble name="Artemis" />);
    expect(screen.getByText('Artemis')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('holds what it does, and keeps the last status while it fades out', () => {
    const { container, rerender } = render(<NameBubble name="Artemis" status="Searching" />);
    const status = container.querySelector('[data-slot="name-bubble-status"]');
    expect(status?.textContent).toBe('Searching');
    expect(status?.getAttribute('aria-hidden')).toBeNull();

    rerender(<NameBubble name="Artemis" />);
    expect(status?.textContent).toBe('Searching');
    expect(status?.getAttribute('aria-hidden')).toBe('true');
  });
});
