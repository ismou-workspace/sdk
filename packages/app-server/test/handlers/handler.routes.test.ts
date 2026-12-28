import {
  APP_PROTOCOL_PATHS,
  type AppManifest,
  type AppManifestDeclaration,
  fillPath,
  type HandledActionCall,
} from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import type { HandledAction, Handlers } from '../../src/handlers/handler.routes.ts';
import { noteType } from '../support/note-types.ts';
import { createTestPlatform, testAccount, testManifest } from '../support/test-platform.ts';

const KINDS: AppManifestDeclaration['kinds'] = {
  [noteType.id]: [
    { kind: 'plain', icon: '/icons/plain.svg' },
    { kind: 'rich', icon: '/icons/rich.svg', template: '/templates/rich.note' },
  ],
};

const HANDLES: AppManifestDeclaration['handles'] = {
  [noteType.id]: { open: ['plain'], preview: ['rich'] },
};

const handlingManifest: AppManifestDeclaration = {
  ...testManifest,
  listed: false,
  kinds: KINDS,
  handles: HANDLES,
};

const previewPath = fillPath(APP_PROTOCOL_PATHS.handledAction, {
  type: noteType.id,
  action: 'preview',
});

const call = (overrides: Partial<HandledActionCall> = {}): HandledActionCall => ({
  entity: { type: noteType.id, providerId: 'drive', ownerId: testAccount.id, id: 'n1', via: null },
  kind: 'rich',
  grant: { accessToken: 'entity-grant', expiresAt: '2030-01-01T00:00:00.000Z' },
  ...overrides,
});

/** A platform handling `preview`, recording what it was asked. */
async function createHandlerTest() {
  const handled: HandledAction[] = [];
  const handlers: Handlers = {
    [noteType.id]: {
      preview: async (action, request) => {
        handled.push(action);
        return new Response(`picture for ${request.headers.get('accept')}`, {
          headers: { 'content-type': 'image/png' },
        });
      },
    },
  };
  const test = await createTestPlatform({ config: { manifest: handlingManifest }, handlers });
  const post = (body: unknown, token?: string) =>
    test.app.request(previewPath, {
      method: 'POST',
      headers: {
        accept: 'image/*',
        'content-type': 'application/json',
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
  return { ...test, handled, post };
}

describe('server action handlers', () => {
  it('run what the core asks, with its token, for the app that asked', async () => {
    const { core, handled, post } = await createHandlerTest();

    const response = await post(
      call(),
      await core.handlerToken({ subject: testAccount.id, callerAppId: 'drive' }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(await response.text()).toBe('picture for image/*');
    expect(handled).toEqual([{ ...call(), callerAppId: 'drive' }]);
  });

  it("refuse anything but the core's handler token", async () => {
    const { core, handled, post } = await createHandlerTest();

    const anonymous = await post(call());
    const provider = await post(
      call(),
      await core.providerToken({ ownerId: testAccount.id, permission: 'notes.note:read' }),
    );
    const forged = await post(call(), 'not-a-token');

    expect([anonymous.status, provider.status, forged.status]).toEqual([401, 403, 401]);
    expect(handled).toEqual([]);
  });

  it('refuse a call about another type, or a kind the app does not handle', async () => {
    const { core, handled, post } = await createHandlerTest();
    const token = await core.handlerToken({ subject: testAccount.id });

    const otherType = await post(
      call({ entity: { ...call().entity, type: 'notes.folder' } }),
      token,
    );
    const otherKind = await post(call({ kind: 'plain' }), token);
    const malformed = await post({ entity: 'n1' }, token);

    expect([otherType.status, otherKind.status, malformed.status]).toEqual([400, 404, 400]);
    expect(handled).toEqual([]);
  });

  it('must match the server actions the manifest handles, at startup', async () => {
    const preview = async () => new Response(null);

    // A server action handled without a handler.
    await expect(createTestPlatform({ config: { manifest: handlingManifest } })).rejects.toThrow(
      /Give the server action "preview"/,
    );
    // A handler of an action the manifest doesn't handle.
    await expect(createTestPlatform({ handlers: { [noteType.id]: { preview } } })).rejects.toThrow(
      /Handle the server action "preview"/,
    );
    // A handler of a page action.
    await expect(
      createTestPlatform({
        config: { manifest: handlingManifest },
        handlers: { [noteType.id]: { preview, open: preview } },
      }),
    ).rejects.toThrow(/Handle the server action "open"/);
  });

  it('are declared in the manifest, with the kinds supported and whether the app is listed', async () => {
    const { app } = await createHandlerTest();

    const manifest = (await (await app.request(APP_PROTOCOL_PATHS.manifest)).json()) as AppManifest;

    expect(manifest).toMatchObject({ listed: false, kinds: KINDS, handles: HANDLES });
  });

  it('take only the kinds the manifest handles the action for', async () => {
    const handlers: Handlers = {
      [noteType.id]: { preview: async () => new Response('picture') },
    };
    // Rich and plain supported, but only plain previewed.
    const manifest: AppManifestDeclaration = {
      ...handlingManifest,
      handles: { [noteType.id]: { preview: ['plain'] } },
    };
    const { app, core } = await createTestPlatform({ config: { manifest }, handlers });
    const token = await core.handlerToken({ subject: testAccount.id });
    const post = (kind: string) =>
      app.request(previewPath, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(call({ kind })),
      });

    expect([(await post('plain')).status, (await post('rich')).status]).toEqual([200, 404]);
  });
});
