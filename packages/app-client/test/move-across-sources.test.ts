import {
  CORE_API_PATHS,
  defineEntityType,
  type Entity,
  fillPath,
} from '@ismou-workspace/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { relayed } from '../src/entities/entities.api.ts';
import {
  describeSourceMove,
  moveAcrossSources,
  type SourceMove,
} from '../src/entities/move-across-sources.ts';
import { stubFetch } from '../src/testing/index.ts';
import { entity, provider } from './support/entities.tsx';

type Data = { name: string };

const original = entity('original') as Entity<Data>;
const copy = entity('copy', { providerId: 'google', data: { name: 'original' } }) as Entity<Data>;
const source = {
  key: 'google',
  providerId: 'google',
  placeId: null,
  name: 'Google',
  iconUrl: 'http://google.test/icon.svg',
  writable: true,
  available: true,
};

const path = ({ type, providerId, ownerId, id }: Entity) =>
  `GET ${relayed(fillPath(CORE_API_PATHS.entity, { type, providerId, ownerId, entityId: id }))}`;

/** The core reading these back. */
function stubReads(...entities: Entity[]) {
  stubFetch(
    Object.fromEntries(
      entities.map((read) => [
        path(read),
        () => Response.json({ provider: provider(), entity: read }),
      ]),
    ),
  );
}

function move(overrides: Partial<SourceMove<Data>> = {}) {
  const restore = vi.fn(async () => {});
  const calls = {
    entity: original,
    to: { source },
    create: vi.fn(async () => copy),
    matches: (made: Entity<Data>, from: Entity<Data>) => made.data.name === from.data.name,
    remove: vi.fn(async (_: Entity<Data>) => restore as (() => Promise<void>) | null),
    ...overrides,
  };
  return { calls, restore };
}

const removed = (calls: ReturnType<typeof move>['calls']) =>
  vi.mocked(calls.remove).mock.calls.map(([gone]) => gone.id);

afterEach(() => vi.unstubAllGlobals());

describe('moveAcrossSources', () => {
  it('removes the original once the copy is read back, and can undo it', async () => {
    stubReads(original, copy);
    const { calls, restore } = move();

    const result = await moveAcrossSources(calls);

    expect(result.status).toBe('moved');
    expect(removed(calls)).toEqual(['original']);
    if (result.status === 'moved') await result.undo?.();
    expect(restore).toHaveBeenCalled();
    expect(removed(calls)).toEqual(['original', 'copy']);
  });

  it('offers no undo when the original is gone for good', async () => {
    stubReads(original, copy);
    const { calls } = move({ remove: async () => null });

    expect(await moveAcrossSources(calls)).toMatchObject({ status: 'moved', undo: null });
  });

  it.each([
    ['gone', () => new Response(null, { status: 404 })],
    [
      'moved',
      () =>
        Response.json({
          provider: provider(),
          entity: { ...original, parent: { type: 'drive.item', id: 'elsewhere' } },
        }),
    ],
  ])('makes nothing of an original %s meanwhile', async (_, answer) => {
    stubFetch({ [path(original)]: answer });
    const { calls } = move();

    expect(await moveAcrossSources(calls)).toMatchObject({ status: 'failed', reason: 'changed' });
    expect(calls.create).not.toHaveBeenCalled();
  });

  it('takes back a copy that doesn’t hold what it should', async () => {
    stubReads(original, copy);
    const { calls } = move({ matches: () => false });

    expect(await moveAcrossSources(calls)).toMatchObject({
      status: 'failed',
      reason: 'mismatch',
      leftover: null,
    });
    expect(removed(calls)).toEqual(['copy']);
  });

  it('says which copy couldn’t be taken back', async () => {
    stubReads(original, copy);
    const { calls } = move({
      matches: () => false,
      remove: async () => Promise.reject(new Error('No.')),
    });

    expect(await moveAcrossSources(calls)).toMatchObject({ leftover: copy });
  });

  it('keeps both when the original can’t go', async () => {
    stubReads(original, copy);
    const refused = new Error('No.');
    const { calls } = move({ remove: async () => Promise.reject(refused) });

    expect(await moveAcrossSources(calls)).toEqual({ status: 'copied', copy, error: refused });
  });
});

describe('describeSourceMove', () => {
  const definition = defineEntityType({
    id: 'calendar.event',
    version: 1,
    parent: null,
    titleFields: ['title'],
    data: z.object({
      title: z.string(),
      exceptions: z.array(z.string()),
      reminder: z.number().nullable(),
    }),
    permissions: { read: null, share: 'read' },
    operations: { list: 'read', read: 'read' },
    lostInMove: [
      { field: 'exceptions', message: 'exceptions' },
      { field: 'reminder', message: 'reminder' },
    ],
    messages: {
      en: {
        name: 'Event',
        plural: 'Events',
        permissions: {
          read: { label: 'Read', description: 'Read.' },
          share: { label: 'Share', description: 'Share.' },
        },
        operations: { list: 'List', read: 'Read' },
        texts: { exceptions: 'Occurrences come back.', reminder: 'Its reminder is lost.' },
      },
    },
  });
  const event = (data: object) => entity('e', { data });

  it('says what this entity holds and would lose, then the shares', () => {
    const lines = describeSourceMove(definition, event({ exceptions: ['a'], reminder: 0 }), {
      locale: 'fr',
      shares: 'One person will lose access.',
    });

    expect(lines).toEqual([
      'Occurrences come back.',
      'Its reminder is lost.',
      'One person will lose access.',
    ]);
  });

  it('leaves out what is empty or kept', () => {
    const lines = describeSourceMove(definition, event({ exceptions: [], reminder: 10 }), {
      locale: 'en',
      kept: ['reminder'],
      shares: null,
    });

    expect(lines).toEqual([]);
  });
});
