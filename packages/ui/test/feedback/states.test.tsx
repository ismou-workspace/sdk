import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ImportTracker } from '../../src/feedback/import-tracker.tsx';
import { PageState } from '../../src/feedback/page-state.tsx';
import { PartialFailure } from '../../src/feedback/partial-failure.tsx';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('PartialFailure', () => {
  it('names the missing source and retries', () => {
    const onRetry = vi.fn();
    render(<PartialFailure sources={['Google']} onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('Google');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('PageState', () => {
  it('offers its verb when there is something to do', () => {
    const onAct = vi.fn();
    render(<PageState state="broken" action={{ onAct }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onAct).toHaveBeenCalledOnce();
  });

  it('says what happened in the preview’s words', () => {
    render(<PageState state="broken" action={{ onAct: vi.fn() }} secondary={{ onAct: vi.fn() }} />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('Your work is safe. Reload the page to continue.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Go back' })).toBeTruthy();
  });

  it('gives the secondary verb its own action', () => {
    const onBack = vi.fn();
    render(<PageState state="pageNotFound" secondary={{ onAct: onBack }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('tells a missing page apart from an empty search', () => {
    render(<PageState state="pageNotFound" action={{ onAct: vi.fn() }} />);
    expect(screen.getByText('Page not found')).toBeTruthy();
    expect(screen.getByText('The link may be out of date or incomplete.')).toBeTruthy();
    expect(screen.queryByText('Nothing found')).toBeNull();
  });

  it('shows loading only when it takes a while', () => {
    vi.useFakeTimers();
    render(<PageState state="loading" />);
    expect(screen.queryByRole('status')).toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('status')).toBeTruthy();
  });
});

describe('ImportTracker', () => {
  it('says how it ended, and lists each failure with its reason', () => {
    render(
      <ImportTracker
        files={[
          { id: '1', name: 'Quote', kind: 'document', progress: 100 },
          { id: '2', name: 'Video', kind: 'video', progress: 0, error: 'Too big.' },
        ]}
      />,
    );
    const pill = screen.getByRole('button', { name: '1 file failed' });
    expect(screen.queryByText('Too big.')).toBeNull();
    fireEvent.click(pill);
    expect(screen.getByText('Too big.')).toBeTruthy();
  });
});
