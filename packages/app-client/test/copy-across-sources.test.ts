import type { Entity } from '@ismou-workspace/contracts';
import { describe, expect, it, vi } from 'vitest';
import {
  CopyTooLargeError,
  copyAcrossSources,
  MAX_COPIED_ACROSS_SOURCES,
  type SourceCopy,
} from '../src/entities/copy-across-sources.ts';
import { entity } from './support/entities.tsx';

const to = {
  source: {
    key: 'google',
    providerId: 'google',
    placeId: null,
    name: 'Google',
    iconUrl: 'http://google.test/icon.svg',
    writable: true,
    available: true,
  },
};

const folder = entity('folder');
const inside: Record<string, Entity[]> = {
  folder: [entity('a'), entity('sub')],
  sub: [entity('b')],
};

const create = () => vi.fn<SourceCopy['create']>(async (item) => entity(`copy-${item.id}`));

function copy(overrides: Partial<SourceCopy> = {}) {
  return {
    items: [folder],
    to,
    children: async (item: Entity) => inside[item.id] ?? [],
    create: create(),
    ...overrides,
  };
}

describe('copyAcrossSources', () => {
  it('makes a folder and what it holds, each in its parent’s copy', async () => {
    const onProgress = vi.fn();
    const made = create();
    const job = copy({ onProgress, create: made });

    const result = await copyAcrossSources(job);

    expect(result).toEqual({ copied: 4, total: 4, copy: entity('copy-folder') });
    expect(made.mock.calls.map(([item, into]) => [item.id, into.parent?.id])).toEqual([
      ['folder', undefined],
      ['a', 'copy-folder'],
      ['sub', 'copy-folder'],
      ['b', 'copy-sub'],
    ]);
    expect(onProgress).toHaveBeenLastCalledWith({ copied: 4, total: 4 });
  });

  it('stops at the first failure, counting what was made', async () => {
    const refused = new Error('Full.');
    const job = copy({
      create: vi.fn(async (item: Entity) => {
        if (item.id === 'sub') throw refused;
        return entity(`copy-${item.id}`);
      }),
    });

    expect(await copyAcrossSources(job)).toEqual({
      copied: 2,
      total: 4,
      copy: entity('copy-folder'),
      error: refused,
    });
  });

  it('stops when cancelled', async () => {
    const controller = new AbortController();
    const job = copy({ signal: controller.signal, onProgress: () => controller.abort() });

    const result = await copyAcrossSources(job);

    expect(result).toMatchObject({ copied: 1, error: { name: 'AbortError' } });
  });

  it(`makes ${MAX_COPIED_ACROSS_SOURCES} things, and nothing of more`, async () => {
    const items = Array.from({ length: MAX_COPIED_ACROSS_SOURCES }, (_, index) =>
      entity(`${index}`),
    );
    expect(await copyAcrossSources(copy({ items }))).toMatchObject({
      copied: MAX_COPIED_ACROSS_SOURCES,
    });

    const made = create();
    const job = copy({ items: [...items, entity('one-more')], create: made });
    await expect(copyAcrossSources(job)).rejects.toBeInstanceOf(CopyTooLargeError);
    expect(made).not.toHaveBeenCalled();
  });
});
