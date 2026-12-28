import type { LookupFunction } from 'node:net';
import { Agent, fetch as agentFetch } from 'undici';
import { createCheckedLookup, isPrivateLiteral, isPublicAddress } from './public-address.ts';

/*
 * `fetch` for addresses a person typed: it must not be a way into the server's own network.
 */

const TIMEOUT_MS = 10_000;
/** Enough for any XML answer. */
const MAX_RESPONSE_BYTES = 20 * 1024 * 1024;

export interface GuardedFetchOptions {
  /** Hosts allowed though their address isn't public, and over `http`. Read at each call. */
  allowedHosts?: () => ReadonlySet<string>;
  /** How long a request and its answer's body may take: 10 s; longer for a file. */
  timeoutMs?: number;
  /** The most bytes of an answer read, 20 MB; `Infinity` for a file, streamed. */
  maxResponseBytes?: number;
  /** How names resolve (tests). What it gives is checked all the same. */
  lookup?: LookupFunction;
}

/** Why a request was never made, or its answer not taken. */
export class GuardedFetchError extends Error {
  override readonly name = 'GuardedFetchError';

  /** `address`: not a public one. `protocol`: not `https`. `credentials` in the address. */
  readonly reason: 'address' | 'protocol' | 'credentials' | 'too-large';

  constructor(reason: GuardedFetchError['reason'], message: string) {
    super(message);
    this.reason = reason;
  }
}

const refusedAddress = () => new GuardedFetchError('address', 'This address is not public.');
const tooLarge = () => new GuardedFetchError('too-large', 'The answer is too large.');

/** The error itself, or what a `fetch` wraps it in. */
function unwrapped(error: unknown): unknown {
  for (let cause = error; cause instanceof Error; cause = cause.cause) {
    if (cause instanceof GuardedFetchError) return cause;
    if ((cause as NodeJS.ErrnoException).code === 'EACCES') return refusedAddress();
  }
  return error;
}

/** The body, failing once it passes `max` bytes. */
function limited(body: ReadableStream<Uint8Array>, max: number): ReadableStream<Uint8Array> {
  let read = 0;
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        read += chunk.byteLength;
        if (read > max) controller.error(tooLarge());
        else controller.enqueue(chunk);
      },
    }),
  );
}

/**
 * A `fetch` that reaches public addresses only (what a name resolves to is checked, and what is
 * connected to is what was checked), over `https`, never follows a redirect (the caller reads
 * the `3xx`), and reads no more than asked. Hosts named by `allowedHosts` may be private and
 * speak `http`. Any method; bodies stream both ways.
 */
export function createGuardedFetch({
  allowedHosts = () => new Set(),
  timeoutMs = TIMEOUT_MS,
  maxResponseBytes = MAX_RESPONSE_BYTES,
  lookup,
}: GuardedFetchOptions = {}): typeof fetch {
  // Two pools: a host no longer allowed never reuses a connection opened while it was.
  const open = new Agent({ connect: { lookup: createCheckedLookup(() => true, lookup) } });
  const guarded = new Agent({ connect: { lookup: createCheckedLookup(isPublicAddress, lookup) } });

  return (async (input: string | URL | Request, init: RequestInit = {}) => {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(request?.url ?? (input as string | URL));
    const allowed = allowedHosts().has(url.hostname);
    if (url.protocol !== 'https:' && !(allowed && url.protocol === 'http:')) {
      throw new GuardedFetchError('protocol', 'Only https addresses are reached.');
    }
    if (url.username || url.password) {
      throw new GuardedFetchError('credentials', 'An address with credentials.');
    }
    if (!allowed && isPrivateLiteral(url.hostname)) throw refusedAddress();

    const body = init.body ?? request?.body;
    const signal = init.signal ?? request?.signal;
    const deadline = AbortSignal.timeout(timeoutMs);
    let answer: Awaited<ReturnType<typeof agentFetch>>;
    try {
      answer = await agentFetch(url, {
        method: init.method ?? request?.method ?? 'GET',
        headers: [...new Headers(init.headers ?? request?.headers)],
        ...(body && { body: body as never, duplex: 'half' as const }),
        redirect: 'manual',
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
        dispatcher: allowed ? open : guarded,
      });
    } catch (error) {
      throw unwrapped(error);
    }
    if (Number(answer.headers.get('content-length')) > maxResponseBytes) {
      await answer.body?.cancel();
      throw tooLarge();
    }
    const stream = answer.body as ReadableStream<Uint8Array> | null;
    const response = new Response(stream && limited(stream, maxResponseBytes), {
      status: answer.status,
      statusText: answer.statusText,
      headers: [...answer.headers],
    });
    Object.defineProperty(response, 'url', { value: answer.url });
    return response;
  }) as typeof fetch;
}
