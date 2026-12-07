import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AvatarStack } from '../../src/components/avatar-stack.tsx';

afterEach(cleanup);

const PEOPLE = ['Ada', 'Grace', 'Alan', 'Edsger', 'Barbara', 'Donald'].map((name) => ({
  id: `id-${name}`,
  name,
}));

describe('AvatarStack', () => {
  it('shows the first faces, then how many more', () => {
    render(
      <AvatarStack
        people={PEOPLE}
        max={4}
        label="People in this note"
        moreLabel={(count) => `${count} more`}
      />,
    );

    expect(screen.getByRole('list', { name: 'People in this note' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Ada' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Edsger' })).toBeTruthy();
    expect(screen.queryByRole('img', { name: 'Barbara' })).toBeNull();
    expect(screen.getByRole('img', { name: '2 more' }).textContent).toBe('+2');
  });

  it('draws nothing for nobody', () => {
    const { container } = render(
      <AvatarStack people={[]} label="People" moreLabel={(count) => `${count} more`} />,
    );

    expect(container.innerHTML).toBe('');
  });
});
