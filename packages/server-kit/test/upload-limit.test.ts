import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { handleError } from '../src/error-handling.ts';
import { limitUploadSize, uploadTooLarge } from '../src/upload-limit.middleware.ts';

const MB = 1024 * 1024;
const app = new Hono()
  .post('/upload', limitUploadSize(MB), (context) => context.body(null, 204))
  .post('/custom', limitUploadSize(MB, 'Too big.'), (context) => context.body(null, 204))
  .onError(handleError);

const post = (path: string, bytes: number) =>
  app.request(path, { method: 'POST', body: new Uint8Array(bytes) });

describe('limitUploadSize', () => {
  it('lets through a body that can hold a file of the limit, envelope included', async () => {
    expect((await post('/upload', MB)).status).toBe(204);
    expect((await post('/upload', MB + 1024)).status).toBe(204);
  });

  it('answers 413 for a body beyond the envelope’s room', async () => {
    const response = await post('/upload', MB + 128 * 1024);
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: { message: 'Files are limited to 1 MB.' } });
  });

  it('says what it is told to', async () => {
    const response = await post('/custom', 2 * MB);
    expect(await response.json()).toEqual({ error: { message: 'Too big.' } });
  });
});

describe('uploadTooLarge', () => {
  it('is a 413 naming the limit in megabytes', () => {
    const error = uploadTooLarge(5 * MB);
    expect(error.status).toBe(413);
    expect(error.message).toBe('Files are limited to 5 MB.');
  });
});
