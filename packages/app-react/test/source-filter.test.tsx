import type { EntitySource } from '@ismou-workspace/app-client';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { useSourceFilter } from '../src/source-filter.tsx';

afterEach(cleanup);

const source = (providerId: string, name: string): EntitySource => ({
  key: providerId,
  providerId,
  placeId: null,
  name,
  iconUrl: '',
  writable: true,
  available: true,
});

const HOME = source('calendar', 'Calendar');
const GOOGLE = source('google', 'Google');

const render = (sources: EntitySource[], address = '/') =>
  renderHook(
    () => ({ filter: useSourceFilter(sources, 'calendar'), search: useLocation().search }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>
      ),
    },
  );

const event = (providerId: string) => ({ providerId, place: null });
type Item = { label?: string; onSelect?: () => void };

describe('useSourceFilter', () => {
  it('offers nothing with one source', () => {
    const { result } = render([HOME]);

    expect(result.current.filter.items).toEqual([]);
    expect(result.current.filter.shows(event('calendar'))).toBe(true);
  });

  it('keeps the choice in the address', () => {
    const { result } = render([HOME, GOOGLE]);
    expect(result.current.filter.active).toBe(false);
    const item = (label: string) =>
      (result.current.filter.items as Item[]).find((one) => one.label === label);

    act(() => item('Google')?.onSelect?.());
    expect(result.current.search).toBe('?source=google');
    expect(result.current.filter.active).toBe(true);
    expect(result.current.filter.shows(event('calendar'))).toBe(false);
    expect(result.current.filter.shows(event('google'))).toBe(true);

    act(() => item('On your server')?.onSelect?.());
    expect(result.current.filter.shows(event('calendar'))).toBe(true);
    expect(result.current.filter.shows(event('google'))).toBe(false);

    act(() => item('Everything')?.onSelect?.());
    expect(result.current.search).toBe('');
  });

  it('ignores a source the address names and the list hasn’t', () => {
    const { result } = render([HOME, GOOGLE], '/?source=gone');

    expect(result.current.filter.shows(event('google'))).toBe(true);
  });
});
