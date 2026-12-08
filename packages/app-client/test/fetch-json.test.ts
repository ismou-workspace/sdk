import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  ApiError,
  fetchJson,
  fetchNoContent,
  UnexpectedResponseError,
} from '../src/http/fetch-json.ts';
import { stubFetch } from '../src/testing/index.ts';

const GreetingSchema = z.object({ message: z.string() });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchJson', () => {
  it('sends JSON with same-origin credentials and parses the response', async () => {
    const fetchMock = stubFetch({
      'POST /api/greetings': () => Response.json({ message: 'hello' }),
    });

    const result = await fetchJson('/api/greetings', GreetingSchema, {
      method: 'POST',
      body: { name: 'Ada' },
    });

    expect(result).toEqual({ message: 'hello' });
    const [path, init] = fetchMock.mock.calls[0] ?? [];
    expect(path).toBe('/api/greetings');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.body).toBe('{"name":"Ada"}');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('rejects responses that do not match the schema with a readable error', async () => {
    stubFetch({ 'GET /api/greetings': () => Response.json({ unexpected: true }) });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const error = await fetchJson('/api/greetings', GreetingSchema).catch((caught) => caught);

    expect(error).toBeInstanceOf(UnexpectedResponseError);
    expect(error.message).not.toContain('invalid_type');
    expect(consoleError).toHaveBeenCalledOnce();
  });

  it('turns an API error body into an ApiError', async () => {
    stubFetch({
      'GET /api/greetings': () =>
        Response.json({ error: { message: 'Email already registered.' } }, { status: 409 }),
    });

    const error = await fetchJson('/api/greetings', GreetingSchema).catch((caught) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, message: 'Email already registered.' });
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    stubFetch({ 'GET /api/greetings': () => new Response('Bad gateway', { status: 502 }) });

    await expect(fetchJson('/api/greetings', GreetingSchema)).rejects.toMatchObject({
      status: 502,
      message: 'Request failed with status 502.',
    });
  });
});

describe('fetchNoContent', () => {
  it('resolves on 204', async () => {
    stubFetch({ 'DELETE /api/apps/1': () => new Response(null, { status: 204 }) });

    await expect(fetchNoContent('/api/apps/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
