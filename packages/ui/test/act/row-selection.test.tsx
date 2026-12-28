import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useRowSelection } from '../../src/act/row-selection.ts';

afterEach(cleanup);

describe('useRowSelection', () => {
  it('picks, drops, takes a range with Shift and clears', () => {
    const { result } = renderHook(() => useRowSelection(['a', 'b', 'c', 'd']));
    act(() => result.current.rowPick('a').onPick());
    expect(result.current.choosing).toBe(true);
    act(() => result.current.rowPick('c').onPick({ range: true }));
    expect([...result.current.selected]).toEqual(['a', 'b', 'c']);
    act(() => result.current.rowPick('b').onPick());
    expect(result.current.rowPick('b').picked).toBe(false);
    act(() => result.current.clear());
    expect(result.current.choosing).toBe(false);
  });
});
