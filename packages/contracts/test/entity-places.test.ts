import { describe, expect, it } from 'vitest';
import {
  isOwnProvider,
  ProviderEntityListSchema,
  ProviderPlaceSchema,
  parseEntityListQuery,
  SEARCH_PARAMS,
} from '../src/entities.ts';
import { EntitySharingSchema, GivenShareListSchema } from '../src/entity-shares.ts';

const account = {
  id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
  email: 'ada@example.com',
  name: 'Ada',
  avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
};
const place = { id: 'work', name: 'Work', icon: '/work.svg', writable: false, available: true };

describe('places', () => {
  it('are named by a short stable id and a path of the app', () => {
    expect(ProviderPlaceSchema.parse(place)).toEqual(place);
    expect(ProviderPlaceSchema.safeParse({ ...place, id: 'My place' }).success).toBe(false);
    expect(ProviderPlaceSchema.safeParse({ ...place, icon: 'work.svg' }).success).toBe(false);
  });

  it('come with a list, and with each entity in one', () => {
    const list = {
      entities: [
        {
          id: 'e1',
          parentId: null,
          url: null,
          createdAt: null,
          updatedAt: null,
          data: {},
          place: 'work',
          writable: false,
        },
      ],
      writable: true,
      places: [place],
    };
    expect(ProviderEntityListSchema.parse(list)).toEqual(list);
  });

  it('stay out of what a list passes on, the search parameters in', () => {
    const { params } = parseEntityListQuery({
      place: 'work',
      [SEARCH_PARAMS.search]: 'boat',
      [SEARCH_PARAMS.limit]: '5',
    });
    expect(params).toEqual({ search: 'boat', limit: '5' });
  });
});

describe('a provider of the account’s own', () => {
  it('is consented and active', () => {
    expect(isOwnProvider({ consented: true, active: true })).toBe(true);
    expect(isOwnProvider({ consented: true, active: false })).toBe(false);
    expect(isOwnProvider({ consented: false, active: true })).toBe(false);
  });
});

describe('shares', () => {
  it('list who reaches an entity through an ancestor, named or not', () => {
    const sharing = {
      owner: account,
      shares: [],
      inherited: [
        {
          account,
          permissions: ['read'],
          from: { type: 'drive.item', id: 'folder', entity: null },
        },
      ],
      permissions: ['read'],
    };
    expect(EntitySharingSchema.parse(sharing)).toEqual(sharing);
  });

  it('list what the account shared, always with someone', () => {
    const entity = { type: 'drive.item', providerId: 'drive', ownerId: 'o', id: 'i' };
    expect(
      GivenShareListSchema.safeParse({ shares: [{ entity, accounts: [account] }] }).success,
    ).toBe(true);
    expect(GivenShareListSchema.safeParse({ shares: [{ entity, accounts: [] }] }).success).toBe(
      false,
    );
  });
});
