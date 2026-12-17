import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCopy } from '../../src/lib/use-copy.ts';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useCopy', () => {
  it('writes to the clipboard, says so for two seconds, and says it again after a second copy', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const { result } = renderHook(() => useCopy());

    await act(() => result.current.copy('secret'));
    expect(writeText).toHaveBeenCalledWith('secret');
    expect(result.current.copied).toBe(true);

    act(() => void vi.advanceTimersByTime(1999));
    expect(result.current.copied).toBe(true);
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current.copied).toBe(false);

    await act(() => result.current.copy('again'));
    expect(result.current.copied).toBe(true);
  });

  it('does not say copied when the clipboard refuses', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn(async () => Promise.reject(new Error('denied'))) },
    });
    const { result } = renderHook(() => useCopy());

    await act(() => result.current.copy('x').catch(() => {}));

    expect(result.current.copied).toBe(false);
  });
});
