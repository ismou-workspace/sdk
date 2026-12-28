import { ApiErrorBodySchema, type ToolEffect } from '@ismou-workspace/contracts';
import type { z } from 'zod';
import { appTransport } from '../transport/app-transport.ts';

/** A non-2xx response of a platform API, carrying the message of its `ApiErrorBody`. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly status: number;
  /** 422: by field id, what is wrong with its value, in the person's language. */
  readonly fields: Readonly<Record<string, string>>;
  /** 409 of a tool: the call does more than its tool declares; ask, then confirm. */
  readonly needs: ToolEffect | undefined;

  constructor(
    status: number,
    message: string,
    { fields = {}, needs }: { fields?: Record<string, string>; needs?: ToolEffect } = {},
  ) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.needs = needs;
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  /** Serialized as JSON; `FormData` is sent as is (multipart, the browser sets the boundary). */
  body?: unknown;
  signal?: AbortSignal;
  /** What the answer may be: JSON unless said otherwise (`text/event-stream`). */
  accept?: string;
}

function encodeBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined) return undefined;
  if (body instanceof FormData) return body;
  headers.set('Content-Type', 'application/json');
  return JSON.stringify(body);
}

/**
 * Sends a request to a path of the app, through the runtime's transport, and answers its
 * response once it succeeded (2xx): a failure is thrown as an `ApiError`. For what isn't JSON (a
 * stream, a file's bytes); JSON calls use `fetchJson`.
 */
export async function fetchResponse(
  path: string,
  { method = 'GET', body, signal, accept = 'application/json' }: RequestOptions = {},
): Promise<Response> {
  const headers = new Headers({ Accept: accept });
  const response = await appTransport().fetch(path, {
    method,
    headers,
    body: encodeBody(body, headers),
    signal,
  });
  if (!response.ok) throw await readApiError(response);
  return response;
}

/** The failure a status and its body say: its `ApiErrorBody`, or a plain message without one. */
export function apiError(status: number, body: unknown): ApiError {
  const parsed = ApiErrorBodySchema.safeParse(body);
  if (!parsed.success) return new ApiError(status, `Request failed with status ${status}.`);
  const { message, fields, needs } = parsed.data.error;
  return new ApiError(status, message, { fields, needs });
}

/** The failure a non-2xx response carries (`apiError`). */
export async function readApiError(response: Response): Promise<ApiError> {
  return apiError(response.status, await response.json().catch(() => null));
}

/** Calls a JSON endpoint and validates its response with a contract schema. */
export async function fetchJson<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  options: RequestOptions = {},
): Promise<z.output<Schema>> {
  const response = await fetchResponse(path, options);
  const parsed = schema.safeParse(await response.json());
  if (parsed.success) return parsed.data;
  // The server and this client disagree on the contract (usually a deploy skew): a bug, not
  // something the person can act on. Details go to the console, the screen gets a plain message.
  console.error(`Unexpected response from ${path}`, parsed.error.issues);
  throw new UnexpectedResponseError(path);
}

/** A 2xx response whose body does not match the contract the client was built with. */
export class UnexpectedResponseError extends Error {
  override readonly name = 'UnexpectedResponseError';
  readonly path: string;

  constructor(path: string) {
    super('The server sent an unexpected response. Reload the page and try again.');
    this.path = path;
  }
}

/** Calls an endpoint that answers `204 No Content`; any response body is ignored. */
export async function fetchNoContent(path: string, options: RequestOptions = {}): Promise<void> {
  await fetchResponse(path, options);
}

/**
 * The values of an `application/x-ndjson` answer, each checked against `schema`, as they arrive.
 * A line cut by the end of the stream, or off contract, is an `UnexpectedResponseError`. Leaving
 * the loop early cancels the answer.
 */
export async function* readNdjson<Schema extends z.ZodType>(
  response: Response,
  schema: Schema,
): AsyncGenerator<z.output<Schema>> {
  const reader = response.body?.getReader();
  if (!reader) throw new UnexpectedResponseError(response.url);

  function parse(line: string): z.output<Schema> {
    try {
      return schema.parse(JSON.parse(line));
    } catch (error) {
      console.error(`Unexpected line from ${response.url}`, error);
      throw new UnexpectedResponseError(response.url);
    }
  }

  // Not `TextDecoderStream`, which not every runtime has (React Native).
  const decoder = new TextDecoder();
  let rest = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      const lines = (rest + decoder.decode(value, { stream: !done })).split('\n');
      rest = done ? '' : (lines.pop() ?? '');
      for (const line of lines) if (line.trim()) yield parse(line);
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}
