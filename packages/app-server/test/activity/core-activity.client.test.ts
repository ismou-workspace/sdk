import { type ActivityReport, CORE_ACTIVITY_PATHS } from '@ismou-workspace/contracts';
import { createLogger } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import {
  createTestPlatform,
  type TestPlatformOptions,
  testAccount,
} from '../support/test-platform.ts';

interface Received {
  authorization: string | undefined;
  body: unknown;
}

/** The core's reporting endpoint, answering `status`. */
function createReportingRoutes(status = 204) {
  const received: Received[] = [];
  const routes = new Hono().post(CORE_ACTIVITY_PATHS.reports, async (context) => {
    received.push({
      authorization: context.req.header('authorization'),
      body: await context.req.json(),
    });
    return status === 204
      ? context.body(null, 204)
      : context.json({ error: { message: 'No.' } }, 403);
  });
  return { routes, received };
}

async function createActivityTest(options: TestPlatformOptions) {
  const logs: Record<string, unknown>[] = [];
  const logger = createLogger({
    name: 'test',
    destination: { write: (line: string) => void logs.push(JSON.parse(line)) },
  });
  const { platform } = await createTestPlatform({ ...options, logger });
  return { activity: platform.activity, logs };
}

const CREATED: ActivityReport = {
  level: 'info',
  action: 'contacts:contact-created',
  accountId: testAccount.id,
  details: { contactId: 'c-1' },
};

describe('core activity client', () => {
  it("reports an event with the app's own token", async () => {
    const core = createReportingRoutes();
    const { activity, logs } = await createActivityTest({ routes: core.routes });

    await activity.record(CREATED);

    expect(core.received).toEqual([{ authorization: 'Bearer app-token-1', body: CREATED }]);
    expect(logs).toEqual([]);
  });

  it('never throws when the core refuses: the refusal is logged', async () => {
    const { activity, logs } = await createActivityTest({
      routes: createReportingRoutes(403).routes,
    });

    await expect(activity.record(CREATED)).resolves.toBeUndefined();
    expect(logs).toMatchObject([
      {
        level: 50,
        action: 'contacts:contact-created',
        status: 403,
        msg: 'The core refused an activity report',
      },
    ]);
  });

  it('never throws when the core is unreachable: the failure is logged', async () => {
    const { activity, logs } = await createActivityTest({
      config: { fetch: () => Promise.reject(new TypeError('fetch failed')) },
    });

    await expect(activity.record(CREATED)).resolves.toBeUndefined();
    expect(logs.at(-1)).toMatchObject({ level: 50, action: 'contacts:contact-created' });
  });

  it('reports nothing before enrollment, without calling the reporting endpoint', async () => {
    const core = createReportingRoutes();
    const { activity, logs } = await createActivityTest({ routes: core.routes, enrolled: false });

    await activity.record(CREATED);

    expect(core.received).toEqual([]);
    expect(logs).toMatchObject([{ level: 50, action: 'contacts:contact-created' }]);
  });
});
