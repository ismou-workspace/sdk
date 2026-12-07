import {
  APP_PROTOCOL_PATHS,
  ENTITY_PARAMS,
  type EntityPointer,
  fillPath,
  type ProviderEntity,
  type TypePermission,
} from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import { describe, expect, it } from 'vitest';
import type { ProviderCall, Providers } from '../../src/providers/provider.routes.ts';
import { NoteSchema } from '../support/note-types.ts';
import { APP_URL, createTestPlatform, testAccount } from '../support/test-platform.ts';

const OTHER = '9a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

interface StoredNote {
  ownerId: string;
  folderId: string;
  text: string;
}

/** Folders and notes in memory, each of an owner. */
function createNotesProvider() {
  const notes = new Map<string, StoredNote>([
    ['n1', { ownerId: testAccount.id, folderId: 'f1', text: 'In f1' }],
    ['n2', { ownerId: testAccount.id, folderId: 'f2', text: 'In f2' }],
  ]);
  const calls: ProviderCall[] = [];
  const toEntity = (id: string, note: StoredNote): ProviderEntity => ({
    id,
    parentId: note.folderId,
    url: `${APP_URL}/notes/${id}`,
    createdAt: null,
    updatedAt: null,
    data: { text: note.text },
  });
  const owned = (call: ProviderCall, id: string) => {
    const note = notes.get(id);
    if (!note || note.ownerId !== call.ownerId) throw new HTTPException(404);
    return note;
  };
  const providers: Providers = {
    'notes.folder': {
      list: async () => [],
      read: async () => Promise.reject(new HTTPException(404)),
    },
    'notes.note': {
      list: async (call) => {
        calls.push(call);
        return [...notes]
          .filter(([, note]) => note.ownerId === call.ownerId)
          .filter(([, note]) => !call.within || note.folderId === call.within.id)
          .map(([id, note]) => toEntity(id, note));
      },
      read: async (call, id) => toEntity(id, owned(call, id)),
      create: async (call, parentId, input) => {
        calls.push(call);
        const { text } = NoteSchema.parse(await input.json());
        const id = `n${notes.size + 1}`;
        const note = { ownerId: call.ownerId, folderId: parentId ?? '', text };
        notes.set(id, note);
        return toEntity(id, note);
      },
      delete: async (call, id) => {
        owned(call, id);
        notes.delete(id);
      },
      operations: {
        archive: async (call, id) => Response.json({ archived: owned(call, id).text }),
        // A 404 about something else than the note: it has no picture.
        picture: async (call, id) => {
          owned(call, id);
          throw new HTTPException(404, { message: 'No picture.' });
        },
      },
      contains: async (call, ancestor: EntityPointer, id) =>
        ancestor.type === 'notes.folder' && owned(call, id).folderId === ancestor.id,
    },
  };
  return { notes, calls, providers };
}

async function createProviderTest() {
  const provider = createNotesProvider();
  const test = await createTestPlatform({ providers: provider.providers });
  const call = async (
    method: string,
    path: string,
    token: { permission: TypePermission; within?: EntityPointer; actorId?: string },
    body?: unknown,
  ) =>
    test.app.request(path, {
      method,
      headers: {
        authorization: `Bearer ${await test.core.providerToken({ ownerId: testAccount.id, ...token })}`,
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  return { ...test, ...provider, call };
}

const notesPath = fillPath(APP_PROTOCOL_PATHS.providedEntities, { type: 'notes.note' });
const notePath = (entityId: string) =>
  fillPath(APP_PROTOCOL_PATHS.providedEntity, { type: 'notes.note', entityId });

describe('provider routes', () => {
  it("list the owner's entities for a token holding the permission", async () => {
    const { call, calls } = await createProviderTest();

    const response = await call('GET', `${notesPath}?search=a`, { permission: 'notes.note:read' });

    expect(response.status).toBe(200);
    expect(((await response.json()) as { entities: ProviderEntity[] }).entities).toHaveLength(2);
    expect(calls[0]).toEqual({
      ownerId: testAccount.id,
      actorId: testAccount.id,
      appId: 'calendar',
      within: undefined,
    });
  });

  it('list nothing, and say so, while the provider offers the owner nothing', async () => {
    const { call, calls, providers } = await createProviderTest();
    const active: ProviderCall[] = [];
    (providers['notes.note'] as { active?: (call: ProviderCall) => boolean }).active = (call) => {
      active.push(call);
      return false;
    };

    const response = await call('GET', notesPath, { permission: 'notes.note:read' });

    expect(await response.json()).toEqual({ entities: [], active: false });
    expect(calls).toEqual([]);
    expect(active[0]?.ownerId).toBe(testAccount.id);
  });

  it('refuse a token without the operation’s permission, or none', async () => {
    const { app, call, notes } = await createProviderTest();

    const written = await call('POST', notesPath, { permission: 'notes.note:read' }, { text: 'x' });
    const anonymous = await app.request(notesPath);

    expect(written.status).toBe(403);
    expect(anonymous.status).toBe(401);
    expect(notes.size).toBe(2);
  });

  it('stay within a shared folder, for whoever it is shared with', async () => {
    const { call, calls } = await createProviderTest();
    const token = {
      permission: 'notes.note:read' as const,
      actorId: OTHER,
      within: { type: 'notes.folder', id: 'f1' },
    };

    const list = await call('GET', notesPath, token);
    const inside = await call('GET', notePath('n1'), token);
    const outside = await call('GET', notePath('n2'), token);

    expect(
      ((await list.json()) as { entities: ProviderEntity[] }).entities.map((note) => note.id),
    ).toEqual(['n1']);
    expect(calls[0]).toMatchObject({ ownerId: testAccount.id, actorId: OTHER });
    expect(inside.status).toBe(200);
    expect(outside.status).toBe(404);
  });

  it('create in a parent within reach only, and never at the top through a share', async () => {
    const { call, notes } = await createProviderTest();
    const within = { type: 'notes.folder', id: 'f1' };
    const permission = 'notes.note:write' as const;

    const inside = await call(
      'POST',
      `${notesPath}?${ENTITY_PARAMS.parent}=f1`,
      { permission, within },
      {
        text: 'New',
      },
    );
    const outside = await call(
      'POST',
      `${notesPath}?${ENTITY_PARAMS.parent}=f2`,
      { permission, within },
      {
        text: 'Out',
      },
    );
    const top = await call('POST', notesPath, { permission }, { text: 'Top' });

    expect(inside.status).toBe(201);
    expect(notes.get('n3')).toMatchObject({ folderId: 'f1', text: 'New' });
    expect(outside.status).toBe(404);
    // A note lives in a folder.
    expect(top.status).toBe(400);
  });

  it("pass the type's own operations through, under their permission", async () => {
    const { call } = await createProviderTest();
    const path = fillPath(APP_PROTOCOL_PATHS.providedOperation, {
      type: 'notes.note',
      entityId: 'n1',
      operation: 'archive',
    });

    const allowed = await call('POST', path, { permission: 'notes.note:write' });
    const refused = await call('POST', path, { permission: 'notes.note:read' });

    expect(await allowed.json()).toEqual({ archived: 'In f1' });
    expect(refused.status).toBe(403);
  });

  it('tell the core an entity is gone only when the owner no longer has it', async () => {
    const { call, notes } = await createProviderTest();
    const picture = fillPath(APP_PROTOCOL_PATHS.providedOperation, {
      type: 'notes.note',
      entityId: 'n1',
      operation: 'picture',
    });
    notes.delete('n2');

    expect((await call('GET', notePath('n2'), { permission: 'notes.note:read' })).status).toBe(410);
    expect((await call('DELETE', notePath('n2'), { permission: 'notes.note:write' })).status).toBe(
      410,
    );
    // The note is there: its missing picture is no reason to drop anything.
    expect((await call('GET', picture, { permission: 'notes.note:read' })).status).toBe(404);
    // Out of a share's reach is no sign of anything either.
    const outside = await call('GET', notePath('n1'), {
      permission: 'notes.note:read',
      within: { type: 'notes.folder', id: 'f2' },
    });
    expect(outside.status).toBe(404);
  });

  it('serve no operation a provider leaves out', async () => {
    const { call } = await createProviderTest();

    const response = await call(
      'PATCH',
      notePath('n1'),
      { permission: 'notes.note:write' },
      {
        text: 'x',
      },
    );

    expect(response.status).toBe(404);
  });
});
