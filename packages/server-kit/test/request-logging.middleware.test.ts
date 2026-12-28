import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createApiApp } from '../src/api-app.ts';
import { createLogger } from '../src/logger.ts';

/** A logger whose JSON lines are kept in memory. */
function createCapturedLogger() {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({
    name: 'test',
    destination: { write: (line: string) => void lines.push(JSON.parse(line)) },
  });
  return { logger, lines };
}

function createTestApp() {
  const { logger, lines } = createCapturedLogger();
  const app = createApiApp({
    publicUrl: 'http://app.test',
    routes: [
      new Hono()
        .get('/api/ok', (context) => context.json({ ok: true }))
        .get('/api/crash', () => {
          throw new Error('boom');
        }),
    ],
    logger,
  });
  return { app, lines };
}

describe('request logging', () => {
  it('writes one line per request, without query string, headers or cookies', async () => {
    const { app, lines } = createTestApp();

    const response = await app.request('/api/ok?email=ada@example.com', {
      headers: { authorization: 'Basic c2VjcmV0', cookie: 'ismou_core_session=secret' },
    });

    expect(response.headers.get('x-request-id')).toBeTruthy();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 30,
      name: 'test',
      method: 'GET',
      path: '/api/ok',
      status: 200,
      reqId: response.headers.get('x-request-id'),
    });
    const written = JSON.stringify(lines);
    expect(written).not.toContain('secret');
    expect(written).not.toContain('ada@example.com');
  });

  it('logs client errors as warnings and server errors as errors, with the stack', async () => {
    const { app, lines } = createTestApp();

    await app.request('/api/missing');
    await app.request('/api/crash');

    expect(lines.map(({ level, status }) => ({ level, status }))).toEqual([
      { level: 40, status: 404 },
      { level: 50, status: undefined },
      { level: 50, status: 500 },
    ]);
    expect(lines[1]).toMatchObject({ msg: 'Unexpected server error', err: { message: 'boom' } });
  });

  it('redacts secrets logged by hand', () => {
    const { logger, lines } = createCapturedLogger();
    logger.info({ details: { password: 'hunter2' }, authorization: 'Bearer x' }, 'oops');
    expect(JSON.stringify(lines)).not.toMatch(/hunter2|Bearer/);
  });
});
