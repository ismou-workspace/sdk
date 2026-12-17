import { HTTPException } from 'hono/http-exception';
import { describe, expect, it } from 'vitest';
import { createCoreApiClient } from '../../src/core-api/core-api.client.ts';
import type { AppSession } from '../../src/session/app-session.repository.ts';

const CORE = 'http://core.test';

/** A client whose core answers with each of `statuses` in turn, recording the calls. */
function setup({
  statuses,
  appToken = 'app-1',
  renewedAppToken = 'app-2',
  renewedSession = { accessToken: 'session-2' },
}: {
  statuses: (number | 'throw')[];
  appToken?: string | null;
  renewedAppToken?: string | null;
  renewedSession?: { accessToken: string } | null;
}) {
  const calls: { url: string; authorization: string | null; redirect?: string }[] = [];
  const client = createCoreApiClient({
    config: {
      coreUrl: CORE,
      appUrl: 'http://app.test',
      manifest: {} as never,
      fetch: (async (input: URL, init: RequestInit) => {
        calls.push({
          url: String(input),
          authorization: new Headers(init.headers).get('authorization'),
          redirect: init.redirect,
        });
        const status = statuses.shift() ?? 200;
        if (status === 'throw') throw new TypeError('connection refused');
        return new Response(null, { status });
      }) as typeof fetch,
    },
    enrollment: {
      appToken: async () => appToken ?? undefined,
      renewAppToken: async () => renewedAppToken ?? undefined,
    },
    sessionService: { renew: async () => (renewedSession ?? undefined) as never },
  });
  return { client, calls };
}

const session = { accessToken: 'session-1' } as AppSession;

describe('as the app', () => {
  it('sends its own token, refusing redirects', async () => {
    const { client, calls } = setup({ statuses: [200] });

    expect((await client.asApp('/api/x')).status).toBe(200);
    expect(calls).toEqual([
      { url: `${CORE}/api/x`, authorization: 'Bearer app-1', redirect: 'error' },
    ]);
  });

  it('renews a refused token once, and answers the retry', async () => {
    const { client, calls } = setup({ statuses: [401, 401] });

    expect((await client.asApp('/api/x')).status).toBe(401);
    expect(calls.map((call) => call.authorization)).toEqual(['Bearer app-1', 'Bearer app-2']);
  });

  it('answers 409 when it is not enrolled, before or after the renewal', async () => {
    const before = setup({ statuses: [200], appToken: null });
    await expect(before.client.asApp('/api/x')).rejects.toMatchObject({ status: 409 });
    expect(before.calls).toEqual([]);

    const after = setup({ statuses: [401], renewedAppToken: null });
    await expect(after.client.asApp('/api/x')).rejects.toMatchObject({ status: 409 });
  });

  it('answers 502 when the core is unreachable', async () => {
    const { client } = setup({ statuses: ['throw'] });

    const error = await client.asApp('/api/x').catch((caught) => caught);

    expect(error).toBeInstanceOf(HTTPException);
    expect(error.status).toBe(502);
  });
});

describe('with a token', () => {
  it('never renews it', async () => {
    const { client, calls } = setup({ statuses: [401] });

    expect((await client.withToken('grant', '/api/x')).status).toBe(401);
    expect(calls).toHaveLength(1);
  });
});

describe('for an account', () => {
  it('renews the session after a 401 and retries with the new token', async () => {
    const { client, calls } = setup({ statuses: [401, 200] });

    expect((await client.forAccount(session, '/api/x')).status).toBe(200);
    expect(calls.map((call) => call.authorization)).toEqual([
      'Bearer session-1',
      'Bearer session-2',
    ]);
  });

  it('asks to sign in when the session can not be renewed, or the retry is refused too', async () => {
    const gone = setup({ statuses: [401], renewedSession: null });
    await expect(gone.client.forAccount(session, '/api/x')).rejects.toMatchObject({ status: 401 });

    const refused = setup({ statuses: [401, 401] });
    await expect(refused.client.forAccount(session, '/api/x')).rejects.toMatchObject({
      status: 401,
    });
  });

  it('leaves other statuses to the caller, without renewing', async () => {
    const { client, calls } = setup({ statuses: [403] });

    expect((await client.forAccount(session, '/api/x')).status).toBe(403);
    expect(calls).toHaveLength(1);
  });
});
