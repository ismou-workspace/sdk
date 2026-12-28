import { APP_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { createTestPlatform, type TestPlatformOptions } from '../support/test-platform.ts';

interface RelayedCall {
  method: string;
  path: string;
  search: string;
  authorization: string | undefined;
  contentType: string | undefined;
  body: string;
}

/** The core's API, recording what reaches it. */
function createCoreApi() {
  const calls: RelayedCall[] = [];
  const routes = new Hono().all('/api/*', async (context) => {
    const url = new URL(context.req.url);
    calls.push({
      method: context.req.method,
      path: url.pathname,
      search: url.search,
      authorization: context.req.header('authorization'),
      contentType: context.req.header('content-type'),
      body: await context.req.text(),
    });
    return new Response('picture', {
      status: 201,
      headers: {
        'content-type': 'image/webp',
        'x-content-type-options': 'nosniff',
        'set-cookie': 'leak=1',
      },
    });
  });
  return { routes, calls };
}

async function createRelayTest(options: Pick<TestPlatformOptions, 'refresh'> = {}) {
  const core = createCoreApi();
  const test = await createTestPlatform({ ...options, routes: core.routes });
  return { ...test, core };
}

const relay = APP_PROTOCOL_PATHS.coreRelay;

describe('core relay', () => {
  it("forwards to the core's API with the session's token, and the answer back", async () => {
    const { app, signIn, core } = await createRelayTest();

    const response = await app.request(`${relay}/entities/notes.note/contact?parent=a%3Ab`, {
      method: 'POST',
      headers: {
        cookie: signIn(),
        'content-type': 'application/json',
        origin: 'http://localhost:4100',
      },
      body: '{"text":"Hi"}',
    });

    expect(response.status).toBe(201);
    expect(await response.text()).toBe('picture');
    expect(response.headers.get('content-type')).toBe('image/webp');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(core.calls).toEqual([
      {
        method: 'POST',
        path: '/api/entities/notes.note/contact',
        search: '?parent=a%3Ab',
        authorization: 'Bearer test-access-token',
        contentType: 'application/json',
        body: '{"text":"Hi"}',
      },
    ]);
  });

  it('renews the grant once the display preferences changed, so no read says the old ones', async () => {
    const refresh = vi.fn(() => ({
      access_token: 'renewed',
      token_type: 'Bearer',
      expires_in: 600,
    }));
    const { app, signIn } = await createRelayTest({ refresh });
    const cookie = signIn();
    const session = () => app.request(APP_PROTOCOL_PATHS.session, { headers: { cookie } });

    await app.request(`${relay}/launcher`, { headers: { cookie } });
    await session();
    expect(refresh).not.toHaveBeenCalled();

    await app.request(`${relay}/preferences/display`, {
      method: 'PATCH',
      headers: {
        cookie,
        'content-type': 'application/json',
        origin: 'http://localhost:4100',
      },
      body: '{"compactRows":true}',
    });
    expect((await session()).status).toBe(200);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('relays nothing but the entities, the entity types, the directory and the launcher', async () => {
    const { app, signIn, core } = await createRelayTest();
    const cookie = signIn();

    const allowed = await Promise.all(
      ['entity-types', 'directory/accounts?search=a', 'launcher'].map((path) =>
        app.request(`${relay}/${path}`, { headers: { cookie } }),
      ),
    );
    const refused = await Promise.all(
      ['accounts', 'apps', 'entities-like', '../apps'].map((path) =>
        app.request(`${relay}/${path}`, { headers: { cookie } }),
      ),
    );

    expect(allowed.map((response) => response.status)).toEqual([201, 201, 201]);
    expect(refused.map((response) => response.status)).toEqual([404, 404, 404, 404]);
    expect(core.calls).toHaveLength(3);
  });

  it('keeps the length of answers only when they were not compressed on the way', async () => {
    const answers = { compressed: false };
    const core = new Hono().all('/api/*', () =>
      Response.json(
        { entities: [] },
        {
          headers: {
            'content-length': '15',
            ...(answers.compressed && { 'content-encoding': 'gzip' }),
          },
        },
      ),
    );
    const { app, signIn } = await createTestPlatform({ routes: core });
    const cookie = signIn();
    const lengthOf = async () =>
      (await app.request(`${relay}/entity-types`, { headers: { cookie } })).headers.get(
        'content-length',
      );

    expect(await lengthOf()).toBe('15');
    // `fetch` hands the body decompressed, under the compressed length.
    answers.compressed = true;
    expect(await lengthOf()).toBeNull();
  });

  it('needs a session', async () => {
    const { app, core } = await createRelayTest();

    const response = await app.request(`${relay}/entity-types`);

    expect(response.status).toBe(401);
    expect(core.calls).toEqual([]);
  });

  it('streams the changes, resuming after the last event, until the page leaves', async () => {
    const seen = { lastEventId: undefined as string | undefined, aborted: false };
    const core = new Hono()
      .get('/api/changes', (context) => {
        seen.lastEventId = context.req.header('last-event-id');
        context.req.raw.signal.addEventListener('abort', () => {
          seen.aborted = true;
        });
        const body = new ReadableStream<Uint8Array>({
          start: (controller) => controller.enqueue(new TextEncoder().encode(': ping\n\n')),
        });
        return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
      })
      .post('/api/change-reports', (context) => context.body(null, 202));
    const { app, signIn } = await createTestPlatform({ routes: core });
    const cookie = signIn();
    const page = new AbortController();

    const response = await app.request(`${relay}/changes`, {
      headers: { cookie, 'last-event-id': 'boot.7' },
      signal: page.signal,
    });
    const reader = response.body?.getReader();
    const first = await reader?.read();
    page.abort();
    const reports = await app.request(`${relay}/change-reports`, {
      method: 'POST',
      headers: { cookie },
    });

    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(new TextDecoder().decode(first?.value)).toBe(': ping\n\n');
    expect(seen.lastEventId).toBe('boot.7');
    await expect.poll(() => seen.aborted).toBe(true);
    expect(reports.status).toBe(404);
  });

  it('passes a range on, and the part answered back', async () => {
    const ranges: (string | undefined)[] = [];
    const routes = new Hono().get('/api/*', (context) => {
      ranges.push(context.req.header('range'), context.req.header('if-range'));
      return context.body('cde', 206, {
        'accept-ranges': 'bytes',
        'content-range': 'bytes 2-4/10',
      });
    });
    const { app, signIn } = await createTestPlatform({ routes });

    const response = await app.request(`${relay}/entities/notes.note`, {
      headers: { cookie: signIn(), range: 'bytes=2-4', 'if-range': '"v1"' },
    });

    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 2-4/10');
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(await response.text()).toBe('cde');
    expect(ranges).toEqual(['bytes=2-4', '"v1"']);
  });
});
