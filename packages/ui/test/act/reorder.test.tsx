import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Reorder } from '../../src/act/reorder.tsx';

afterEach(cleanup);

describe('Reorder', () => {
  it('moves a line one step, and not past an end', () => {
    const onReorder = vi.fn();
    render(
      <Reorder
        items={[
          { id: 'mail', label: 'Mail' },
          { id: 'drive', label: 'Drive' },
        ]}
        onReorder={onReorder}
      />,
    );
    const up = screen.getByRole<HTMLButtonElement>('button', { name: 'Move Mail up' });
    expect(up.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Move Mail down' }));
    expect(onReorder).toHaveBeenCalledWith(['drive', 'mail']);
  });
});
