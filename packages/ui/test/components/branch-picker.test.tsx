import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BranchPicker } from '../../src/components/branch-picker.tsx';

afterEach(cleanup);

describe('BranchPicker', () => {
  it('shows nothing for a single version', () => {
    const { container } = render(
      <BranchPicker index={1} count={1} onPrevious={() => {}} onNext={() => {}} />,
    );

    expect(container.childElementCount).toBe(0);
  });

  it('steps through the versions, stopping at both ends', () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(<BranchPicker index={1} count={3} onPrevious={onPrevious} onNext={onNext} />);

    expect(screen.getByText('1 / 3')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Previous version' })).toHaveProperty(
      'disabled',
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next version' }));
    expect(onNext).toHaveBeenCalledOnce();
    expect(onPrevious).not.toHaveBeenCalled();
  });
});
