import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  ApiError,
  fetchJson,
  fetchNoContent,
  fetchResponse,
  readNdjson,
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

  it('carries what is wrong with each field, and what a call needs', async () => {
    stubFetch({
      'POST /api/greetings': () =>
        Response.json(
          {
            error: { message: 'Check this.', fields: { name: 'Too long.' }, needs: 'destroy' },
          },
          { status: 409 },
        ),
    });

    await expect(
      fetchJson('/api/greetings', GreetingSchema, { method: 'POST' }),
    ).rejects.toMatchObject({ fields: { name: 'Too long.' }, needs: 'destroy' });
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    stubFetch({ 'GET /api/greetings': () => new Response('Bad gateway', { status: 502 }) });

    await expect(fetchJson('/api/greetings', GreetingSchema)).rejects.toMatchObject({
      status: 502,
      message: 'Request failed with status 502.',
    });
  });
});

describe('fetchResponse', () => {
  it('sends FormData as is, leaving the Content-Type to the browser', async () => {
    const fetchMock = stubFetch({ 'POST /api/upload': () => new Response(null, { status: 204 }) });
    const form = new FormData();

    await fetchNoContent('/api/upload', { method: 'POST', body: form });

    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(init?.body).toBe(form);
    expect(new Headers(init?.headers).has('Content-Type')).toBe(false);
  });

  it('asks for what the caller accepts', async () => {
    const fetchMock = stubFetch({ 'GET /api/stream': () => new Response('') });

    await fetchResponse('/api/stream', { accept: 'text/event-stream' });

    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(new Headers(init?.headers).get('Accept')).toBe('text/event-stream');
  });
});

describe('fetchNoContent', () => {
  it('throws the API error of a failure', async () => {
    stubFetch({
      'DELETE /api/apps/1': () =>
        Response.json({ error: { message: 'Forbidden.' } }, { status: 403 }),
    });

    await expect(fetchNoContent('/api/apps/1', { method: 'DELETE' })).rejects.toMatchObject({
      status: 403,
      message: 'Forbidden.',
    });
  });

  it('resolves on 204', async () => {
    stubFetch({ 'DELETE /api/apps/1': () => new Response(null, { status: 204 }) });

    await expect(fetchNoContent('/api/apps/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});

describe('readNdjson', () => {
  /** An answer arriving in these pieces. */
  function answer(...pieces: (string | Uint8Array)[]) {
    const encoder = new TextEncoder();
    return new Response(
      new ReadableStream({
        start(controller) {
          for (const piece of pieces) {
            controller.enqueue(typeof piece === 'string' ? encoder.encode(piece) : piece);
          }
          controller.close();
        },
      }),
    );
  }

  async function read(response: Response) {
    const values: unknown[] = [];
    for await (const value of readNdjson(response, GreetingSchema)) values.push(value);
    return values;
  }

  it('puts lines cut mid-way back together, a character’s bytes included', async () => {
    const bytes = new TextEncoder().encode('{"message":"é"}\n');
    const cut = bytes.indexOf(0xc3) + 1;

    const values = await read(
      answer('{"mess', 'age":"a"}\n\n', bytes.slice(0, cut), bytes.slice(cut), '{"message":"z"}'),
    );

    expect(values).toEqual([{ message: 'a' }, { message: 'é' }, { message: 'z' }]);
  });

  it.each([
    ['a line cut by the end of the answer', '{"message":"a"}\n{"mess'],
    ['a line off contract', '{"message":"a"}\n{"other":1}\n'],
  ])('refuses %s, after what came before', async (_, text) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const lines = readNdjson(answer(text), GreetingSchema);

    expect((await lines.next()).value).toEqual({ message: 'a' });
    await expect(lines.next()).rejects.toBeInstanceOf(UnexpectedResponseError);
  });

  it('cancels the answer when the reader leaves', async () => {
    const cancel = vi.fn();
    const response = new Response(
      new ReadableStream({
        start: (controller) => controller.enqueue(new TextEncoder().encode('{"message":"a"}\n')),
        cancel,
      }),
    );

    for await (const _ of readNdjson(response, GreetingSchema)) break;

    expect(cancel).toHaveBeenCalled();
  });
});
