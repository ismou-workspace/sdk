import {
  APP_PROTOCOL_PATHS,
  ENTITY_PARAMS,
  fillPath,
  type ProviderEntity,
  type TypePermission,
} from '@ismou-workspace/contracts';
import { createSilentLogger } from '@ismou-workspace/server-kit';
import { HTTPException } from 'hono/http-exception';
import { describe, expect, it, vi } from 'vitest';
import { createCoreChangesClient } from '../../src/changes/core-changes.client.ts';
import type { ProviderCall, Providers } from '../../src/providers/provider.routes.ts';
import { NoteSchema } from '../support/note-types.ts';
import { createTestPlatform, testAccount } from '../support/test-platform.ts';

const OWNER = testAccount.id;

/** Folders and the notes in them, in memory, all the owner's. */
function createNotesProvider() {
  const folders = new Set(['f1', 'f2']);
  const notes = new Map([['n1', { folderId: 'f1', text: 'In f1' }]]);
  const toNote = (id: string): ProviderEntity => {
    const note = notes.get(id);
    if (!note) throw new HTTPException(404);
    return { id, parentId: note.folderId, url: null, createdAt: null, updatedAt: null, data: note };
  };
  const providers: Providers = {
    'notes.folder': {
      list: async () => [],
      read: async (_call, id) => {
        if (!folders.has(id)) throw new HTTPException(404);
        return { id, parentId: null, url: null, createdAt: null, updatedAt: null, data: {} };
      },
    },
    'notes.note': {
      list: async () => [...notes.keys()].map(toNote),
      read: async (_call, id) => toNote(id),
      create: async (_call, parentId, input) => {
        const { text } = NoteSchema.parse(await input.json());
        const id = `n${notes.size + 1}`;
        notes.set(id, { folderId: parentId ?? '', text });
        return toNote(id);
      },
      update: async (_call, id, { parentId }) => {
        const note = notes.get(id);
        if (!note) throw new HTTPException(404);
        if (parentId) note.folderId = parentId;
        return toNote(id);
      },
      delete: async (_call, id) => {
        toNote(id);
        notes.delete(id);
      },
      operations: {
        archive: async (_call, id) => Response.json(toNote(id)),
        picture: async () => Response.json({ message: 'A picture.' }),
      },
      contains: async (_call, ancestor, id) => toNote(id).parentId === ancestor.id,
    },
  };
  return { notes, providers };
}

async function createChangesTest(providers = createNotesProvider().providers) {
  const test = await createTestPlatform({ providers });
  const call = async (method: string, path: string, permission: TypePermission, body?: unknown) =>
    test.app.request(path, {
      method,
      headers: {
        authorization: `Bearer ${await test.core.providerToken({ ownerId: OWNER, permission })}`,
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  return { ...test, call };
}

const notesPath = fillPath(APP_PROTOCOL_PATHS.providedEntities, { type: 'notes.note' });
const notePath = (entityId: string) =>
  fillPath(APP_PROTOCOL_PATHS.providedEntity, { type: 'notes.note', entityId });
const change = (id: string, kind: string, folderId?: string) => ({
  kind: 'entity',
  type: 'notes.note',
  ownerId: OWNER,
  id,
  change: kind,
  ancestors: folderId ? [{ type: 'notes.folder', id: folderId }] : [],
});

describe('writes through the core', () => {
  it('report a creation, within its parent', async () => {
    const { call, core } = await createChangesTest();

    const response = await call(
      'POST',
      `${notesPath}?${ENTITY_PARAMS.parent}=f2`,
      'notes.note:write',
      { text: 'New' },
    );

    expect(response.status).toBe(201);
    expect(await core.changes()).toEqual([change('n2', 'created', 'f2')]);
  });

  it('report a move within both the place it left and the one it joined', async () => {
    const { call, core } = await createChangesTest();

    await call('PATCH', `${notePath('n1')}?${ENTITY_PARAMS.parent}=f2`, 'notes.note:write');

    expect(await core.changes()).toEqual([
      change('n1', 'updated', 'f2'),
      change('n1', 'updated', 'f1'),
    ]);
  });

  it('report a deletion within where the entity was', async () => {
    const { call, core } = await createChangesTest();

    const response = await call('DELETE', notePath('n1'), 'notes.note:write');

    expect(response.status).toBe(204);
    expect(await core.changes()).toEqual([change('n1', 'deleted', 'f1')]);
  });

  it('report an operation that may write, sent to write, once it succeeded', async () => {
    const { call, core } = await createChangesTest();

    await call('POST', `${notePath('n1')}/operations/archive`, 'notes.note:write');
    await call('GET', `${notePath('n1')}/operations/archive`, 'notes.note:write');
    await call('POST', `${notePath('n1')}/operations/picture`, 'notes.note:read');

    expect(await core.changes()).toEqual([change('n1', 'updated', 'f1')]);
  });

  it('report nothing for reads, nor for writes that failed', async () => {
    const { call, core } = await createChangesTest();

    await call('GET', notesPath, 'notes.note:read');
    await call('GET', notePath('n1'), 'notes.note:read');
    await call('DELETE', notePath('missing'), 'notes.note:write');
    await call('POST', `${notesPath}?${ENTITY_PARAMS.parent}=f1`, 'notes.note:write', {});

    expect(await core.changes()).toEqual([]);
  });
});

describe('platform.changes', () => {
  it('sends what changed together, once each, with the topics', async () => {
    const { platform, core } = await createChangesTest();

    void platform.changes.entity({
      type: 'notes.note',
      ownerId: OWNER,
      id: 'n1',
      change: 'updated',
    });
    void platform.changes.entity({
      type: 'notes.note',
      ownerId: OWNER,
      id: 'n1',
      change: 'updated',
    });
    void platform.changes.topic(null, 'settings');
    await platform.changes.topic(OWNER, 'labels');

    expect(core.state.changeReports).toHaveLength(1);
    expect(await core.changes()).toEqual([
      change('n1', 'updated', 'f1'),
      { kind: 'topic', accountId: null, topic: 'settings' },
      { kind: 'topic', accountId: OWNER, topic: 'labels' },
    ]);

    await core.clearChanges();
    await platform.changes.topic(OWNER, 'labels');
    expect(await core.changes()).toEqual([{ kind: 'topic', accountId: OWNER, topic: 'labels' }]);
  });

  it('sends a report the core finds too fast again, after the wait it asks', async () => {
    vi.useFakeTimers();
    try {
      const statuses = [429, 429, 202];
      const sent: number[] = [];
      const changes = createCoreChangesClient({
        appId: 'notes',
        types: [],
        providers: {},
        coreApi: {
          asApp: async () => {
            sent.push(Date.now());
            const status = statuses.shift() ?? 202;
            return new Response(null, { status, headers: { 'retry-after': '3' } });
          },
        },
        logger: createSilentLogger(),
      });

      const reported = changes.topic(OWNER, 'labels');
      await vi.advanceTimersByTimeAsync(10_000);
      await reported;

      expect(sent).toHaveLength(3);
      expect(sent.map((at) => at - (sent[0] ?? 0))).toEqual([0, 3000, 6000]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('names some entities of a type within the parent given', async () => {
    const { platform, core } = await createChangesTest();

    await platform.changes.entity({
      type: 'notes.note',
      ownerId: OWNER,
      id: null,
      change: 'deleted',
      parentId: 'f2',
    });

    expect(await core.changes()).toEqual([{ ...change('', 'deleted', 'f2'), id: null }]);
  });

  it('asks the provider for the ancestors when it tells them', async () => {
    const { providers } = createNotesProvider();
    const asked: ProviderCall[] = [];
    const note = providers['notes.note'];
    if (note) {
      note.ancestors = async (call) => {
        asked.push(call);
        return [{ type: 'notes.folder', id: 'f9' }];
      };
    }
    const { platform, core } = await createChangesTest(providers);

    await platform.changes.entity({
      type: 'notes.note',
      ownerId: OWNER,
      id: 'n1',
      change: 'updated',
    });

    expect(await core.changes()).toEqual([change('n1', 'updated', 'f9')]);
    expect(asked[0]).toMatchObject({ ownerId: OWNER, within: undefined });
  });

  it('never throws, the core refusing or the type not provided', async () => {
    const { platform, core } = await createChangesTest();
    core.revoke();

    await expect(
      platform.changes.entity({ type: 'other.type', ownerId: OWNER, id: 'x', change: 'created' }),
    ).resolves.toBeUndefined();
    await expect(platform.changes.topic(OWNER, 'labels')).resolves.toBeUndefined();
  });
});
