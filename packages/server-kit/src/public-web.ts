import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import type { LookupFunction } from 'node:net';
import { createCheckedLookup, isPrivateLiteral, isPublicAddress } from './public-address.ts';

/** Pictures a browser shows without running anything (no SVG). */
export const PUBLIC_IMAGE_TYPES: ReadonlySet<string> = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/bmp',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

/** What the public web didn't give: refused, unreachable, too slow, too large, of another type. */
export class PublicWebError extends Error {
  override readonly name = 'PublicWebError';

  /**
   * The site answered, though not with what was asked (a status, a type, a size, redirects):
   * asking again won't change it. Otherwise it wasn't reached (a name, a connection, a timeout),
   * and may be later.
   */
  readonly answered: boolean;

  constructor(message: string, { answered = false }: { answered?: boolean } = {}) {
    super(message);
    this.answered = answered;
  }
}

export interface PublicWebRequest {
  /** `GET` when left out. */
  method?: 'GET' | 'POST';
  /** A form to send (`POST`). */
  body?: URLSearchParams;
  /** The `Accept` header (`image/*`, `text/html`). */
  accept: string;
  /**
   * The types answered that are taken (`PUBLIC_IMAGE_TYPES`); any other is refused. Left out: any,
   * for a request whose answer only says it was received.
   */
  contentTypes?: ReadonlySet<string>;
  /** The most read: past it, the answer is refused. */
  maxBytes: number;
  /** Who asks, as sites read it: `Mozilla/5.0 (compatible; <name>)` is sent. */
  client: string;
  timeoutMs?: number;
  /** 3 for a `GET`, none otherwise: what was sent is never sent again elsewhere. */
  maxRedirects?: number;
  /** How names resolve (tests): public addresses only by default. */
  lookup?: LookupFunction;
}

export interface PublicWebResponse {
  /** Where the answer came from, after redirects: what relative links in it start from. */
  url: URL;
  /** Its type, lower case, without parameters. */
  contentType: string;
  body: Buffer;
}

/** Resolves a name to its public addresses only: what the request connects to is what was checked. */
const publicLookup = createCheckedLookup(isPublicAddress);

type ResolvedRequest = PublicWebRequest &
  Required<Pick<PublicWebRequest, 'method' | 'timeoutMs' | 'maxRedirects' | 'lookup'>>;

function send(url: URL, request: ResolvedRequest): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const open = url.protocol === 'https:' ? httpsRequest : httpRequest;
    const body = request.body?.toString();
    const outgoing = open(
      url,
      {
        method: request.method,
        lookup: request.lookup,
        timeout: request.timeoutMs,
        headers: {
          accept: request.accept,
          'user-agent': `Mozilla/5.0 (compatible; ${request.client})`,
          ...(body !== undefined && {
            'content-type': 'application/x-www-form-urlencoded',
            'content-length': Buffer.byteLength(body),
          }),
        },
      },
      resolve,
    );
    outgoing.on('timeout', () => outgoing.destroy(new PublicWebError('It took too long.')));
    outgoing.on('error', reject);
    outgoing.end(body);
  });
}

/**
 * Fetches something of the public web for a client, so the site never sees who asked (their
 * address, when): from public addresses only (whatever a client names, the server never reaches
 * its own network), following a few redirects, of the types asked and no larger than asked.
 */
export async function fetchFromPublicWeb(
  address: string,
  options: PublicWebRequest,
): Promise<PublicWebResponse> {
  const method = options.method ?? 'GET';
  const request: ResolvedRequest = {
    timeoutMs: 10_000,
    maxRedirects: method === 'GET' ? 3 : 0,
    lookup: publicLookup,
    ...options,
    method,
  };
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new PublicWebError('Not a URL.');
  }
  for (let redirects = 0; ; redirects += 1) {
    if (url.protocol !== 'http:' && url.protocol !== 'https:')
      throw new PublicWebError('Not a web address.');
    if (url.username || url.password) throw new PublicWebError('An address with credentials.');
    if (isPrivateLiteral(url.hostname)) throw new PublicWebError('Not a public address.');
    const response = await send(url, request).catch((error: Error) => {
      throw error instanceof PublicWebError ? error : new PublicWebError(error.message);
    });
    const status = response.statusCode ?? 0;
    if (status >= 300 && status < 400 && response.headers.location) {
      response.resume();
      if (redirects >= request.maxRedirects)
        throw new PublicWebError('Too many redirects.', { answered: true });
      url = new URL(response.headers.location, url);
      continue;
    }
    // A `POST` succeeded on any 2xx; a read on the whole thing only.
    if (method === 'GET' ? status !== 200 : status < 200 || status >= 300) {
      response.resume();
      throw new PublicWebError(`The server answered ${status}.`, { answered: true });
    }
    const contentType =
      (response.headers['content-type'] ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (request.contentTypes && !request.contentTypes.has(contentType)) {
      response.resume();
      throw new PublicWebError(`Not what was asked (${contentType || 'no type'}).`, {
        answered: true,
      });
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of response) {
      size += (chunk as Buffer).length;
      if (size > request.maxBytes) {
        response.destroy();
        throw new PublicWebError('Too large.', { answered: true });
      }
      chunks.push(chunk as Buffer);
    }
    return { url, contentType, body: Buffer.concat(chunks) };
  }
}
