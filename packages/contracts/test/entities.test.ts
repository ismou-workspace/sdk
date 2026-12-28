import { describe, expect, it } from 'vitest';
import { formatHandleQuery, HANDLE_PARAMS, parseHandleQuery } from '../src/app-protocol.ts';
import {
  ENTITY_PARAMS,
  formatEntityListQuery,
  formatOwnedId,
  formatPointer,
  isProviderSelected,
  parseEntityListQuery,
  parseOwnedId,
  parsePointer,
} from '../src/entities.ts';

describe('entity pointers', () => {
  it('round-trip, an id keeping its own colons', () => {
    const pointer = { type: 'drive.item', id: 'a:b:c' };
    expect(formatPointer(pointer)).toBe('drive.item:a:b:c');
    expect(parsePointer(formatPointer(pointer))).toEqual(pointer);
  });

  it.each([undefined, '', 'drive.item', ':id', 'drive.item:'])('read nothing from %j', (value) => {
    expect(parsePointer(value)).toBeUndefined();
  });
});

describe('owned ids', () => {
  it('round-trip, an id keeping its own colons', () => {
    expect(parseOwnedId(formatOwnedId({ ownerId: 'acc', id: 'x:y' }))).toEqual({
      ownerId: 'acc',
      id: 'x:y',
    });
  });

  it.each([undefined, '', 'acc', ':id', 'acc:'])('read nothing from %j', (value) => {
    expect(parseOwnedId(value)).toBeUndefined();
  });
});

describe('entity list queries', () => {
  it('carry the provider filter and the parameters for the providers', () => {
    const query = formatEntityListQuery({ only: ['a', 'b'], except: ['c'] }, { search: 'x y' });
    const parsed = parseEntityListQuery(Object.fromEntries(new URLSearchParams(query)));
    expect(parsed).toEqual({
      filter: { only: ['a', 'b'], except: ['c'] },
      params: { search: 'x y' },
    });
  });

  it('keep the platform’s own parameters from the providers', () => {
    const { params } = parseEntityListQuery({
      [ENTITY_PARAMS.via]: 'v',
      [ENTITY_PARAMS.parent]: 'p',
      search: 'x',
    });
    expect(params).toEqual({ search: 'x' });
  });

  it('ask every provider without a filter', () => {
    expect(parseEntityListQuery({}).filter).toEqual({ only: undefined, except: undefined });
    expect(formatEntityListQuery()).toBe('');
  });
});

describe('isProviderSelected', () => {
  it('lets a provider in unless left out of `only` or named in `except`', () => {
    expect(isProviderSelected({}, 'a')).toBe(true);
    expect(isProviderSelected({ only: ['a'] }, 'a')).toBe(true);
    expect(isProviderSelected({ only: ['a'] }, 'b')).toBe(false);
    expect(isProviderSelected({ except: ['a'] }, 'a')).toBe(false);
    expect(isProviderSelected({ only: ['a'], except: ['a'] }, 'a')).toBe(false);
  });
});

describe('handle queries', () => {
  const target = { providerId: 'drive', ownerId: 'acc', id: 'f1', kind: 'memo', via: null };

  it('round-trip, with or without a share to go through', () => {
    expect(parseHandleQuery(new URLSearchParams(formatHandleQuery(target)))).toEqual(target);
    const shared = { ...target, via: 'drive.item:folder' };
    expect(parseHandleQuery(new URLSearchParams(formatHandleQuery(shared)))).toEqual(shared);
  });

  it('name no entity when a part is missing', () => {
    for (const missing of [
      HANDLE_PARAMS.provider,
      HANDLE_PARAMS.owner,
      HANDLE_PARAMS.id,
      HANDLE_PARAMS.kind,
    ]) {
      const query = new URLSearchParams(formatHandleQuery(target));
      query.delete(missing);
      expect(parseHandleQuery(query)).toBeUndefined();
    }
  });
});
