import { CORE_API_PATHS, ENTITY_PARAMS, fillPath } from '@ismou-workspace/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  createEntity,
  deleteEntity,
  deleteEntityShare,
  type EntityTarget,
  entityOperationUrl,
  listEntities,
  relayed,
  updateEntity,
  withQuery,
} from '../src/entities/entities.api.ts';
import { entityKey, entityTarget, invalidateEntities } from '../src/entities/use-entities.ts';
import { createQueryClient } from '../src/http/query-client.ts';
import { stubFetch } from '../src/testing/index.ts';

const target: EntityTarget = {
  type: 'drive.item',
  providerId: 'drive',
  ownerId: 'ada',
  id: 'report',
  via: null,
};
const entityPath = relayed(
  fillPath(CORE_API_PATHS.entity, {
    type: 'drive.item',
    providerId: 'drive',
    ownerId: 'ada',
    entityId: 'report',
  }),
);

afterEach(() => vi.unstubAllGlobals());

describe('withQuery', () => {
  it('drops undefined values, and the "?" when nothing is left', () => {
    expect(withQuery('/p', { a: '1', b: undefined })).toBe('/p?a=1');
    expect(withQuery('/p', { a: undefined })).toBe('/p');
  });

  it('encodes values', () => {
    expect(withQuery('/p', { q: 'a&b=c' })).toBe('/p?q=a%26b%3Dc');
  });
});

describe('entity requests', () => {
  it('act through a share when the entity is reached via one', async () => {
    const fetchMock = stubFetch({
      [`DELETE ${entityPath}`]: () => new Response(null, { status: 204 }),
    });

    await deleteEntity({ ...target, via: { type: 'drive.item', id: 'team' } });

    const [url] = fetchMock.mock.calls[0] ?? [];
    expect(new URL(String(url), 'http://web.test').searchParams.get(ENTITY_PARAMS.via)).toBe(
      'drive.item:team',
    );
  });

  it('create in a parent of its owner, through the share reaching it', async () => {
    const created = { type: 'drive.item', providerId: 'drive', ownerId: 'ada', id: 'n1' };
    const path = relayed(
      fillPath(CORE_API_PATHS.providerEntities, { type: 'drive.item', providerId: 'drive' }),
    );
    const fetchMock = stubFetch({
      [`POST ${path}`]: () => Response.json({ entity: created, data: {} }),
    });

    await createEntity(
      {
        type: 'drive.item',
        providerId: 'drive',
        parent: { ownerId: 'bob', id: 'folder', via: { type: 'drive.item', id: 'team' } },
        body: { name: 'x' },
      },
      z.unknown(),
    ).catch(() => {});

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    const params = new URL(String(url), 'http://web.test').searchParams;
    expect(params.get(ENTITY_PARAMS.parent)).toBe('bob:folder');
    expect(params.get(ENTITY_PARAMS.via)).toBe('drive.item:team');
    expect(init?.body).toBe('{"name":"x"}');
  });

  it('create at the top in the place asked for', async () => {
    const path = relayed(
      fillPath(CORE_API_PATHS.providerEntities, { type: 'drive.item', providerId: 'dav' }),
    );
    const fetchMock = stubFetch({ [`POST ${path}`]: () => Response.json({}, { status: 500 }) });

    await createEntity(
      { type: 'drive.item', providerId: 'dav', placeId: 'work', body: {} },
      z.unknown(),
    ).catch(() => {});

    const params = new URL(String(fetchMock.mock.calls[0]?.[0]), 'http://web.test').searchParams;
    expect(params.get(ENTITY_PARAMS.place)).toBe('work');
  });

  it('update by PATCH, moving with the parent parameter and no body for a move alone', async () => {
    const fetchMock = stubFetch({
      [`PATCH ${entityPath}`]: () => Response.json({}, { status: 500 }),
    });

    await updateEntity(target, { parentId: 'folder2' }, z.unknown()).catch(() => {});

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(new URL(String(url), 'http://web.test').searchParams.get(ENTITY_PARAMS.parent)).toBe(
      'folder2',
    );
    expect(init?.body).toBeUndefined();
  });

  it('list with the provider filter and the providers’ parameters in the query', async () => {
    const path = relayed(fillPath(CORE_API_PATHS.entities, { type: 'calendar.event' }));
    const fetchMock = stubFetch({ [`GET ${path}`]: () => Response.json({}, { status: 500 }) });

    await listEntities('calendar.event', z.unknown(), {
      filter: { only: ['calendar', 'google'] },
      params: { from: '2026-12-01' },
    }).catch(() => {});

    const params = new URL(String(fetchMock.mock.calls[0]?.[0]), 'http://web.test').searchParams;
    expect(params.get(ENTITY_PARAMS.only)).toBe('calendar,google');
    expect(params.get('from')).toBe('2026-12-01');
  });

  it('delete a share by account', async () => {
    const path = relayed(
      fillPath(CORE_API_PATHS.entityShare, {
        type: 'drive.item',
        providerId: 'drive',
        ownerId: 'ada',
        entityId: 'report',
        accountId: 'bob',
      }),
    );
    const fetchMock = stubFetch({
      [`DELETE ${path}`]: () => new Response(null, { status: 204 }),
    });

    await deleteEntityShare(target, 'bob');

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('name an operation’s URL, carrying the share', () => {
    const url = entityOperationUrl(
      { ...target, via: { type: 'drive.item', id: 'team' } },
      'download',
    );

    const parsed = new URL(url, 'http://web.test');
    expect(parsed.pathname.endsWith('/download')).toBe(true);
    expect(parsed.searchParams.get(ENTITY_PARAMS.via)).toBe('drive.item:team');
  });
});

describe('entity helpers', () => {
  it('key entities unambiguously, whatever the characters of their ids', () => {
    expect(entityKey({ providerId: 'a', ownerId: 'b:c', id: 'd' })).not.toBe(
      entityKey({ providerId: 'a', ownerId: 'b', id: 'c:d' }),
    );
  });

  it('target an entity through the share its access came by', () => {
    expect(
      entityTarget({
        type: 'drive.item',
        providerId: 'drive',
        ownerId: 'ada',
        id: 'report',
        access: { via: { type: 'drive.item', id: 'team' }, permissions: [] },
      } as never),
    ).toEqual({ ...target, via: { type: 'drive.item', id: 'team' } });
  });

  it('invalidate the lists of each type, whatever their options', async () => {
    const queryClient = createQueryClient();
    const spy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidateEntities(queryClient, 'a.b', 'c.d');

    expect(spy.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ['entities', 'a.b'],
      ['entities', 'c.d'],
    ]);
  });
});
