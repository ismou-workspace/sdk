import { describe, expect, it } from 'vitest';
import { isHomeSource, sourceOf, sourcesOf } from '../src/entities/sources.ts';
import { provider } from './support/entities.tsx';

const place = { id: 'work', name: 'Work', iconUrl: 'http://dav.test/work.svg' };

describe('sources', () => {
  const sources = sourcesOf([
    provider(),
    provider({
      id: 'dav',
      writable: true,
      places: [
        { ...place, writable: true, available: true },
        { ...place, id: 'home', name: 'Home', writable: false, available: false },
      ],
    }),
    provider({ id: 'shared-only', consented: false }),
    provider({ id: 'off', active: false }),
  ]);

  it('are the account’s own providers, one for each place', () => {
    expect(sources.map(({ key, writable, available }) => [key, writable, available])).toEqual([
      ['drive', true, true],
      ['dav:work', true, true],
      ['dav:home', false, false],
    ]);
  });

  it('are found by an entity’s provider and place, and the app’s own is home', () => {
    const found = sourceOf({ providerId: 'dav', place: 'home' }, sources);
    expect(found?.name).toBe('Home');
    expect(sourceOf({ providerId: 'off', place: null }, sources)).toBeUndefined();
    expect(sources.filter((source) => isHomeSource(source, 'drive'))).toHaveLength(1);
  });
});
