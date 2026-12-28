import { CORE_STORAGE_PATHS, fillPath, type StoredFile } from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { describe, expect, it } from 'vitest';
import { CORE_URL, createTestPlatform } from '../support/test-platform.ts';

const FILE_ID = '3d2c1b0a-9f8e-4d7c-a6b5-4c3d2e1f0a9b';
const PUBLIC_URL = new URL(fillPath(CORE_STORAGE_PATHS.publicFile, { fileId: FILE_ID }), CORE_URL)
  .href;

interface Received {
  authorization?: string;
  visibility?: string;
  fileType?: string;
}

interface FakeCoreOptions {
  /** Answers every request with this status and error message instead. */
  refuse?: { status: 400 | 404 | 413 | 415 | 500; message: string };
}

/** The core's storage endpoints, called by the app with its own token. */
function createFakeCore({ refuse }: FakeCoreOptions = {}) {
  const received: Received[] = [];
  const deleted: string[] = [];
  const guard = createMiddleware(async (context, next) => {
    received.push({ authorization: context.req.header('authorization') });
    if (refuse) return context.json({ error: { message: refuse.message } }, refuse.status);
    await next();
  });
  const routes = new Hono()
    .use(CORE_STORAGE_PATHS.files, guard)
    .use(CORE_STORAGE_PATHS.file, guard)
    .post(CORE_STORAGE_PATHS.files, async (context) => {
      const form = await context.req.formData();
      const file = form.get('file');
      Object.assign(received.at(-1) ?? {}, {
        visibility: form.get('visibility'),
        fileType: file instanceof Blob ? file.type : undefined,
      });
      return context.json(
        {
          id: FILE_ID,
          visibility: 'public',
          contentType: 'image/webp',
          size: 42,
          createdAt: new Date(0).toISOString(),
          publicUrl: PUBLIC_URL,
        } satisfies StoredFile,
        201,
      );
    })
    .get(CORE_STORAGE_PATHS.file, (context) =>
      context.body('picture-bytes', 200, { 'content-type': 'image/webp' }),
    )
    .delete(CORE_STORAGE_PATHS.file, (context) => {
      deleted.push(context.req.param('fileId'));
      return context.body(null, 204);
    });
  return { routes, received, deleted };
}

async function createStorageTest(options: FakeCoreOptions & { enrolled?: boolean } = {}) {
  const core = createFakeCore(options);
  const { platform } = await createTestPlatform({
    routes: core.routes,
    enrolled: options.enrolled,
  });
  return { core, storage: platform.storage };
}

const photo = () => new Blob(['png-bytes'], { type: 'image/png' });

describe('core storage client', () => {
  it("uploads a file with the app's own token", async () => {
    const { core, storage } = await createStorageTest();

    const stored = await storage.upload({ file: photo(), visibility: 'public' });

    expect(stored).toMatchObject({ id: FILE_ID, publicUrl: PUBLIC_URL });
    expect(core.received).toEqual([
      { authorization: 'Bearer app-token-1', visibility: 'public', fileType: 'image/png' },
    ]);
  });

  it('reads and deletes files', async () => {
    const { core, storage } = await createStorageTest();

    const content = await storage.read(FILE_ID);
    await storage.delete(FILE_ID);

    expect(content.headers.get('content-type')).toBe('image/webp');
    expect(await content.text()).toBe('picture-bytes');
    expect(core.deleted).toEqual([FILE_ID]);
  });

  it('builds the public URL of a file', async () => {
    const { storage } = await createStorageTest();
    expect(storage.publicUrl(FILE_ID)).toBe(PUBLIC_URL);
  });

  it('answers 409 before enrollment, without calling the storage', async () => {
    const { core, storage } = await createStorageTest({ enrolled: false });

    await expect(storage.upload({ file: photo(), visibility: 'private' })).rejects.toMatchObject({
      status: 409,
    });
    expect(core.received).toEqual([]);
  });

  it.each([413, 415] as const)('relays a %i refusal with the core message', async (status) => {
    const { storage } = await createStorageTest({
      refuse: { status, message: 'Not this file.' },
    });

    await expect(storage.upload({ file: photo(), visibility: 'public' })).rejects.toMatchObject({
      status,
      message: 'Not this file.',
    });
  });

  it('answers 502 when the core refuses otherwise', async () => {
    const { storage } = await createStorageTest({
      refuse: { status: 500, message: 'Boom.' },
    });

    await expect(storage.upload({ file: photo(), visibility: 'public' })).rejects.toMatchObject({
      status: 502,
    });
    await expect(storage.delete(FILE_ID)).rejects.toMatchObject({ status: 502 });
  });

  it('treats a file already gone as deleted, and an unknown file as not found', async () => {
    const { storage } = await createStorageTest({
      refuse: { status: 404, message: 'File not found.' },
    });

    await expect(storage.delete(FILE_ID)).resolves.toBeUndefined();
    await expect(storage.read(FILE_ID)).rejects.toMatchObject({ status: 404 });
  });

  it('answers 502 when the core is unreachable', async () => {
    const { platform } = await createTestPlatform({
      config: { fetch: () => Promise.reject(new TypeError('fetch failed')) },
    });

    await expect(platform.storage.delete(FILE_ID)).rejects.toMatchObject({ status: 502 });
  });

  it('reads a part of a file when a range is asked', async () => {
    const routes = new Hono().get(CORE_STORAGE_PATHS.file, (context) =>
      context.body(context.req.header('range') ?? '', 206),
    );
    const { platform } = await createTestPlatform({ routes });

    const response = await platform.storage.read(FILE_ID, { range: 'bytes=0-1' });

    expect(response.status).toBe(206);
    expect(await response.text()).toBe('bytes=0-1');
  });
});
