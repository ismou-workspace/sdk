import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Reorder } from '../../src/act/reorder.tsx';

afterEach(cleanup);

describe('Reorder', () => {
  it('draws a drag handle on each line, and no step buttons', () => {
    render(
      <Reorder
        items={[
          { id: 'mail', label: 'Mail' },
          { id: 'drive', label: 'Drive' },
        ]}
        onReorder={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Move Mail' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Move Drive' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Move Mail up' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Move Mail down' })).toBeNull();
  });
});
