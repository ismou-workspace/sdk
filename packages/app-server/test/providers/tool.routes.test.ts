import {
  APP_PROTOCOL_PATHS,
  ENTITY_PARAMS,
  type EntityPointer,
  fillPath,
  type ProviderEntityList,
  TOOL_CALL_PART,
  TOOL_FILE_PART,
  type TypePermission,
} from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import { providedTypes } from '../../src/providers/provider.routes.ts';
import { folderType, noteType } from '../support/note-types.ts';
import { createTestPlatform, testAccount } from '../support/test-platform.ts';
import { createToolProvider } from '../support/test-providers.ts';

async function createToolTest() {
  const provider = createToolProvider();
  const test = await createTestPlatform({ providers: provider.providers });
  const bearer = async (permission: TypePermission, within?: EntityPointer) =>
    `Bearer ${await test.core.providerToken({ ownerId: testAccount.id, permission, within })}`;
  const call = async (
    tool: string,
    body: unknown,
    {
      permission = 'notes.note:write' as TypePermission,
      within = undefined as EntityPointer | undefined,
      query = '',
    } = {},
  ) => {
    const form = body instanceof FormData;
    return test.app.request(
      `${fillPath(APP_PROTOCOL_PATHS.providedTool, { type: 'notes.note', tool })}${query}`,
      {
        method: 'POST',
        headers: {
          authorization: await bearer(permission, within),
          ...(!form && { 'content-type': 'application/json' }),
        },
        body: form ? body : JSON.stringify(body),
      },
    );
  };
  return { ...test, ...provider, call, bearer };
}

const inF1: EntityPointer = { type: 'notes.folder', id: 'f1' };

describe('tool routes', () => {
  it('run the tool on its target and report what it did', async () => {
    const { call, calls, core } = await createToolTest();

    const renamed = await call('rename', { entity: 'n1', input: { text: 'New' } });
    const added = await call(
      'add',
      { input: { text: 'Added' } },
      { query: `?${ENTITY_PARAMS.place}=work` },
    );
    const binned = await call('bin', { entity: 'n1', input: {} });

    expect(renamed.status).toBe(200);
    expect(await added.json()).toMatchObject({ undo: { tool: 'bin', entity: 'n2' } });
    expect(binned.status).toBe(200);
    expect(calls.map(({ call: { place }, context }) => [context.entityId, place])).toEqual([
      ['n1', undefined],
      [undefined, 'work'],
      ['n1', undefined],
    ]);
    expect(
      (await core.changes()).map(({ id, change }: Record<string, unknown>) => [id, change]),
    ).toEqual([
      ['n1', 'updated'],
      ['n2', 'created'],
      ['n1', 'deleted'],
    ]);
  });

  it('answers 409 with what a call needs, and runs it once confirmed', async () => {
    const { call } = await createToolTest();
    const body = { entity: 'n1', input: { text: 'guests' } };

    const asked = await call('rename', body);
    const confirmed = await call('rename', { ...body, confirmed: true });

    expect(asked.status).toBe(409);
    expect(await asked.json()).toEqual({
      error: { message: 'It has guests.', needs: 'invite' },
    });
    expect(confirmed.status).toBe(200);
  });

  it('answers 422 for an input the tool refuses', async () => {
    const { call } = await createToolTest();

    expect((await call('rename', { entity: 'n1', input: { text: 3 } })).status).toBe(422);
    const field = await call('rename', { entity: 'n1', input: { text: 'field' } });
    expect(await field.json()).toEqual({ error: { message: 'No.', fields: { text: 'No.' } } });
  });

  it("needs the tool's own permission", async () => {
    const { call } = await createToolTest();
    const body = { entity: 'n1', input: {} };

    expect((await call('rename', body, { permission: 'notes.note:read' })).status).toBe(403);
    expect((await call('unknown', body)).status).toBe(404);
  });

  it.each([
    ['rename', { input: {} }],
    ['rename', { entity: 'n1', parent: 'f1', input: {} }],
    ['add', { entity: 'n1', input: {} }],
    ['tidy', { parent: 'f1', input: {} }],
    ['attach', { entity: 'n1', input: {} }],
    ['rename', { entity: 'n1' }],
  ])('refuses a call of %s that does not fit it: %j', async (tool, body) => {
    const { call } = await createToolTest();
    expect((await call(tool, body)).status).toBe(400);
  });

  it('stays within a share', async () => {
    const { call } = await createToolTest();
    const within = { within: inF1 };

    expect((await call('tidy', { input: {} }, within)).status).toBe(404);
    expect((await call('add', { input: {} }, within)).status).toBe(404);
    expect((await call('add', { parent: 'f2', input: {} }, within)).status).toBe(404);
    expect((await call('add', { parent: 'f1', input: {} }, within)).status).toBe(200);
  });

  it('takes the files of a tool that has some', async () => {
    const { call, calls } = await createToolTest();
    const form = (count: number) => {
      const data = new FormData();
      data.set(TOOL_CALL_PART, JSON.stringify({ entity: 'n1', input: {} }));
      for (let index = 0; index < count; index += 1) {
        data.append(TOOL_FILE_PART, new File(['x'], `${index}.txt`));
      }
      return data;
    };

    expect((await call('attach', form(2))).status).toBe(200);
    expect((await call('attach', form(3))).status).toBe(400);
    expect((await call('rename', form(0))).status).toBe(400);
    expect(calls[0]?.context.files.map(({ name }) => name)).toEqual(['0.txt', '1.txt']);
  });

  it('says beside a list what the source is like, never within a share', async () => {
    const { app, bearer } = await createToolTest();
    const list = async (within?: EntityPointer) => {
      const response = await app.request(
        fillPath(APP_PROTOCOL_PATHS.providedEntities, { type: 'notes.note' }),
        { headers: { authorization: await bearer('notes.note:read', within) } },
      );
      return (await response.json()) as ProviderEntityList;
    };

    expect(await list()).toMatchObject({ writable: false, places: [{ id: 'work' }] });
    expect(Object.keys(await list(inF1))).toEqual(['entities']);
  });

  it("are listed in the manifest, a tool the type lacks stopping the app's start", () => {
    const { providers } = createToolProvider();
    expect(providedTypes([folderType, noteType], providers)['notes.note']?.tools).toEqual([
      'add',
      'rename',
      'bin',
      'tidy',
      'attach',
    ]);
    const note = providers['notes.note'];
    if (!note) throw new Error('No note provider.');
    expect(() =>
      providedTypes([folderType, noteType], {
        ...providers,
        'notes.note': { ...note, tools: { sing: async () => ({}) } },
      }),
    ).toThrow('"sing" is not a tool');
  });
});
