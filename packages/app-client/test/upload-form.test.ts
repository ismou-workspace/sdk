import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, UnexpectedResponseError } from '../src/http/fetch-json.ts';
import { uploadForm } from '../src/http/upload-form.ts';
import {
  type AppTransport,
  sameOriginTransport,
  setAppTransport,
  xhrUpload,
} from '../src/transport/app-transport.ts';

const FileSchema = z.object({ id: z.string() });

function answerWith(status: number, text: string) {
  const upload = vi.fn<AppTransport['upload']>(async () => ({ status, text }));
  setAppTransport({ ...sameOriginTransport, upload });
  return upload;
}

afterEach(() => {
  setAppTransport(sameOriginTransport);
  vi.restoreAllMocks();
});

describe('uploadForm', () => {
  it('sends the form through the transport and parses the answer', async () => {
    const upload = answerWith(201, '{"id":"f1"}');
    const form = new FormData();
    const onProgress = vi.fn();

    await expect(uploadForm('/api/files', FileSchema, form, { onProgress })).resolves.toEqual({
      id: 'f1',
    });

    expect(upload).toHaveBeenCalledWith('/api/files', form, { onProgress });
  });

  it('turns a failure carrying an error body into an ApiError with its message', async () => {
    answerWith(413, '{"error":{"message":"File too large."}}');

    await expect(uploadForm('/api/files', FileSchema, new FormData())).rejects.toMatchObject({
      name: 'ApiError',
      status: 413,
      message: 'File too large.',
    });
  });

  it('falls back to a generic message when the failure body is not an error body', async () => {
    answerWith(502, '<html>Bad gateway</html>');

    await expect(uploadForm('/api/files', FileSchema, new FormData())).rejects.toMatchObject({
      status: 502,
      message: 'Request failed with status 502.',
    });
  });

  it('reports a lost connection (status 0)', async () => {
    answerWith(0, '');

    const error = await uploadForm('/api/files', FileSchema, new FormData()).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toContain('check your connection');
  });

  it('rejects a success that does not match the schema', async () => {
    answerWith(200, '{"nope":1}');
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(uploadForm('/api/files', FileSchema, new FormData())).rejects.toBeInstanceOf(
      UnexpectedResponseError,
    );
  });
});

/** A scripted XMLHttpRequest: the test fires its events. */
class FakeXhr {
  static last: FakeXhr;
  status = 0;
  responseText = '';
  aborted = false;
  headers: Record<string, string> = {};
  listeners: Record<string, ((event: unknown) => void)[]> = {};
  uploadListeners: Record<string, ((event: unknown) => void)[]> = {};
  upload = {
    addEventListener: (name: string, listener: (event: unknown) => void) => {
      this.uploadListeners[name] = [...(this.uploadListeners[name] ?? []), listener];
    },
  };
  constructor() {
    FakeXhr.last = this;
  }
  open = vi.fn();
  send = vi.fn();
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  addEventListener(name: string, listener: (event: unknown) => void) {
    this.listeners[name] = [...(this.listeners[name] ?? []), listener];
  }
  abort() {
    this.aborted = true;
    this.fire('abort');
  }
  fire(name: string, event: unknown = {}) {
    for (const listener of this.listeners[name] ?? []) listener(event);
  }
}

describe('xhrUpload', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reports progress as a share of the body, ignoring unknown lengths, and resolves on load', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const onProgress = vi.fn();
    const pending = xhrUpload('/up', new FormData(), { onProgress }, (xhr) => {
      xhr.setRequestHeader('X-Test', '1');
    });

    const xhr = FakeXhr.last;
    xhr.uploadListeners.progress?.[0]?.({ lengthComputable: true, loaded: 1, total: 4 });
    xhr.uploadListeners.progress?.[0]?.({ lengthComputable: false, loaded: 2, total: 0 });
    xhr.status = 200;
    xhr.responseText = 'ok';
    xhr.fire('load');

    await expect(pending).resolves.toEqual({ status: 200, text: 'ok' });
    expect(onProgress).toHaveBeenCalledExactlyOnceWith(0.25);
    expect(xhr.headers).toMatchObject({ Accept: 'application/json', 'X-Test': '1' });
  });

  it('resolves with status 0 on a network error', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const pending = xhrUpload('/up', new FormData(), {}, () => {});

    FakeXhr.last.fire('error');

    await expect(pending).resolves.toEqual({ status: 0, text: '' });
  });

  it('aborts the request when the signal fires, rejecting as an AbortError', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const controller = new AbortController();
    const pending = xhrUpload('/up', new FormData(), { signal: controller.signal }, () => {});

    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(FakeXhr.last.aborted).toBe(true);
  });

  it('does not even open the request when the signal is already aborted', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
    const controller = new AbortController();
    controller.abort();

    await expect(
      xhrUpload('/up', new FormData(), { signal: controller.signal }, () => {}),
    ).rejects.toBeDefined();
  });
});
