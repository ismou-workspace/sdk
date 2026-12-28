import { CORE_API_PATHS } from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createTestPlatform, testAccount } from '../support/test-platform.ts';

const input = {
  accountId: testAccount.id,
  level: 'important' as const,
  messages: { en: { title: 'New email', body: 'From Ada' } },
};

async function createNotificationsTest(status: 202 | 404 | 500, enrolled = true) {
  const received: { method: string; search: string; body: string }[] = [];
  const routes = new Hono().all(CORE_API_PATHS.notifications, async (context) => {
    received.push({
      method: context.req.method,
      search: new URL(context.req.url).search,
      body: await context.req.text(),
    });
    return context.body(null, status);
  });
  const { platform } = await createTestPlatform({ routes, enrolled });
  return { notifications: platform.notifications, received };
}

describe('notifications', () => {
  it.each([
    [202, 'sent'],
    [404, 'gone'],
    [500, 'failed'],
  ] as const)('answer %i of the core as %s', async (status, outcome) => {
    const { notifications, received } = await createNotificationsTest(status);
    expect(await notifications.send(input)).toBe(outcome);
    expect(JSON.parse(received[0]?.body ?? '')).toEqual(input);
  });

  it('never throw', async () => {
    const { notifications } = await createNotificationsTest(202, false);
    expect(await notifications.send(input)).toBe('failed');
    await expect(notifications.clear(testAccount.id, 'mail:1')).resolves.toBeUndefined();
  });

  it('take back what a tag names', async () => {
    const { notifications, received } = await createNotificationsTest(202);
    await notifications.clear(testAccount.id, 'mail:1');
    expect(received[0]).toMatchObject({
      method: 'DELETE',
      search: `?account=${testAccount.id}&tag=mail%3A1`,
    });
  });
});
