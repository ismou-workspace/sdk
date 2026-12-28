import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { FieldError, handleError, handleNotFound, NeedsError } from '../src/error-handling.ts';
import { validate } from '../src/validation.ts';

function createTestApp() {
  return new Hono()
    .post('/echo', validate('json', z.object({ name: z.string().min(2) })), (context) =>
      context.json(context.req.valid('json')),
    )
    .get('/conflict', () => {
      throw new HTTPException(409, { message: 'Already there.' });
    })
    .get('/field', () => {
      throw new FieldError({ address: 'This address isn’t complete.' });
    })
    .get('/needs', () => {
      throw new NeedsError('invite', 'It has guests.');
    })
    .get('/crash', () => {
      throw new Error('secret internals');
    })
    .onError(handleError)
    .notFound(handleNotFound);
}

const postJson = (app: Hono, body: string) =>
  app.request('/echo', { method: 'POST', body, headers: { 'content-type': 'application/json' } });

describe('error handling', () => {
  const app = createTestApp();

  it('serializes HTTP exceptions', async () => {
    const response = await app.request('/conflict');
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: { message: 'Already there.' } });
  });

  it('says which fields are wrong, the first one as the message', async () => {
    const response = await app.request('/field');
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      error: {
        message: 'This address isn’t complete.',
        fields: { address: 'This address isn’t complete.' },
      },
    });
  });

  it('says what a call needs beyond what it declared', async () => {
    const response = await app.request('/needs');
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: { message: 'It has guests.', needs: 'invite' },
    });
  });

  it('hides unexpected errors', async () => {
    const response = await app.request('/crash');
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain('secret');
  });

  it('answers unknown routes with a JSON 404', async () => {
    expect((await app.request('/nope')).status).toBe(404);
  });
});

describe('validate', () => {
  const app = createTestApp();

  it('passes valid data through', async () => {
    expect(await (await postJson(app, JSON.stringify({ name: 'Ada' }))).json()).toEqual({
      name: 'Ada',
    });
  });

  it('answers 400 with a readable message', async () => {
    const response = await postJson(app, JSON.stringify({ name: 'A' }));
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { message: string } };
    expect(body.error.message).toContain('name');
  });
});
