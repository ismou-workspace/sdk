import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MenuHead } from '../../src/act/menu.tsx';
import { FailureBanner } from '../../src/feedback/failure-banner.tsx';
import { TileSkeleton } from '../../src/feedback/skeleton.tsx';

afterEach(cleanup);

describe('FailureBanner', () => {
  it('says what did not load, with one thing to do', () => {
    const onRetry = vi.fn();
    render(<FailureBanner title="Contacts didn’t load" onRetry={onRetry} />);
    expect(screen.getByText('Contacts didn’t load')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('TileSkeleton', () => {
  it('draws as many tiles as asked, hidden from the readers', () => {
    const { container } = render(<TileSkeleton count={5} />);
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    expect(container.firstElementChild?.children).toHaveLength(5);
  });
});

describe('MenuHead', () => {
  it('names whose menu it is, and its address under the name', () => {
    render(<MenuHead media={{ icon: 'user' }} title="Ada" detail="ada@example.com" />);
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByText('ada@example.com')).toBeTruthy();
  });
});
