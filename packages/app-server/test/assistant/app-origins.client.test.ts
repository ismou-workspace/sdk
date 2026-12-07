import { CORE_API_PATHS } from '@ismou-workspace/contracts';
import { createSilentLogger } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import {
  APP_ORIGINS_TTL_MS,
  createAppOriginsClient,
} from '../../src/assistant/app-origins.client.ts';
import { createTestPlatform } from '../support/test-platform.ts';

const ORIGINS = ['http://localhost:4000', 'http://localhost:4300'];

/** The core's origins endpoint, counting the calls and what authenticated them. */
function createOriginsRoutes(origins: readonly string[] = ORIGINS) {
  const calls: (string | undefined)[] = [];
  const routes = new Hono().get(CORE_API_PATHS.appOrigins, (context) => {
    calls.push(context.req.header('authorization'));
    return context.json({ origins });
  });
  return { routes, calls };
}

describe('frame ancestors', () => {
  it("reads the origins from the core with the app's own token", async () => {
    const core = createOriginsRoutes();
    const { platform } = await createTestPlatform({ routes: core.routes });

    expect(await platform.frameAncestors()).toEqual(ORIGINS);
    expect(core.calls).toEqual(['Bearer app-token-1']);
  });

  it('reads them again once a minute has passed, once for concurrent pages', async () => {
    let time = 0;
    const answers = [['http://a.test'], ['http://b.test']];
    const asApp = async () => Response.json({ origins: answers.shift() });
    const client = createAppOriginsClient({
      coreApi: { asApp },
      logger: createSilentLogger(),
      now: () => time,
    });

    const [first, second] = await Promise.all([client.frameAncestors(), client.frameAncestors()]);
    expect(first).toEqual(['http://a.test']);
    expect(second).toEqual(['http://a.test']);
    time = APP_ORIGINS_TTL_MS - 1;
    expect(await client.frameAncestors()).toEqual(['http://a.test']);
    time = APP_ORIGINS_TTL_MS;
    expect(await client.frameAncestors()).toEqual(['http://b.test']);
  });

  it('keeps the last origins, or none, while the core can not tell', async () => {
    let time = 0;
    let answer: () => Promise<Response> = async () => Response.json({ origins: ['http://a.test'] });
    const client = createAppOriginsClient({
      coreApi: { asApp: () => answer() },
      logger: createSilentLogger(),
      now: () => time,
    });

    expect(await client.frameAncestors()).toEqual(['http://a.test']);
    answer = async () => new Response(null, { status: 502 });
    time = APP_ORIGINS_TTL_MS;
    expect(await client.frameAncestors()).toEqual(['http://a.test']);

    const fresh = createAppOriginsClient({
      coreApi: { asApp: () => Promise.reject(new Error('This app is not enrolled.')) },
      logger: createSilentLogger(),
    });
    expect(await fresh.frameAncestors()).toEqual([]);
  });
});
