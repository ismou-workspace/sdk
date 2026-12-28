import {
  APP_PROTOCOL_PATHS,
  CORE_API_PATHS,
  CORE_RELAYED_PATHS,
  MAX_ENTITY_BODY_BYTES,
} from '@ismou-workspace/contracts';
import { type HttpOnlyCookie, limitUploadSize } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { CoreApiClient } from '../core-api/core-api.client.ts';
import type { AppSessionRepository } from '../session/app-session.repository.ts';
import { readSessionToken } from '../session/require-permissions.middleware.ts';
import type { SessionService } from '../session/session.service.ts';

export interface CoreRelayRoutesOptions {
  coreApi: Pick<CoreApiClient, 'forAccount'>;
  sessionService: Pick<SessionService, 'resolve'>;
  sessionCookie: HttpOnlyCookie;
  sessions: Pick<AppSessionRepository, 'expireGrantsOf'>;
}

/**
 * Request headers the core reads, passed on as they are (`last-event-id`: a stream resuming;
 * `range` and `if-range`: part of a file, to play a video).
 */
const FORWARDED_REQUEST_HEADERS = ['accept', 'content-type', 'if-range', 'last-event-id', 'range'];

/** Answer headers the web client needs: what the answer is, and how to treat it. */
const FORWARDED_RESPONSE_HEADERS = [
  'accept-ranges',
  'cache-control',
  'content-disposition',
  'content-length',
  'content-range',
  'content-security-policy',
  'content-type',
  'etag',
  'last-modified',
  'x-content-type-options',
];

const BODYLESS_METHODS = ['GET', 'HEAD'];

/**
 * The relay: the app's web client reaches the core's API (entities, entity types, directory,
 * launcher, the stream of changes: `CORE_RELAYED_PATHS`) at `APP_PROTOCOL_PATHS.coreRelay`, its server adding the
 * session's access token (a browser's session, or a native client's). The browser never holds a
 * core token, and the core needs no CORS.
 * Requests and answers pass through as they are, answers streamed; nothing is read or rewritten.
 * A change of the display preferences also expires the account's grants here: its sessions read
 * after it must not say the old ones, and the core's event may arrive later.
 */
export function createCoreRelayRoutes({
  coreApi,
  sessionService,
  sessionCookie,
  sessions,
}: CoreRelayRoutesOptions) {
  const prefix = APP_PROTOCOL_PATHS.coreRelay;

  return new Hono().all(
    `${prefix}/*`,
    limitUploadSize(MAX_ENTITY_BODY_BYTES, 'The request is too large.'),
    async (context) => {
      const url = new URL(context.req.url);
      const path = `/api${url.pathname.slice(prefix.length)}`;
      const relayed = CORE_RELAYED_PATHS.some(
        (allowed) => path === allowed || path.startsWith(`${allowed}/`),
      );
      if (!relayed) throw new HTTPException(404, { message: 'Not found.' });

      const session = await sessionService.resolve(readSessionToken(context, sessionCookie));
      if (!session) throw new HTTPException(401, { message: 'Sign in to continue.' });

      const headers = new Headers();
      for (const name of FORWARDED_REQUEST_HEADERS) {
        const value = context.req.header(name);
        if (value) headers.set(name, value);
      }
      const method = context.req.method;
      // Buffered: a refused token is renewed and the request sent again, body included.
      const body = BODYLESS_METHODS.includes(method) ? undefined : await context.req.arrayBuffer();
      // The client leaving ends the request to the core: a stream of changes stops with its page.
      const response = await coreApi.forAccount(session, `${path}${url.search}`, {
        method,
        headers,
        body,
        signal: context.req.raw.signal,
      });

      if (response.ok && method === 'PATCH' && path === CORE_API_PATHS.displayPreferences) {
        sessions.expireGrantsOf(session.account.id);
      }

      const answer = new Headers();
      for (const name of FORWARDED_RESPONSE_HEADERS) {
        const value = response.headers.get(name);
        if (value) answer.set(name, value);
      }
      // `fetch` decompresses a compressed answer (a proxy in front of the core) but keeps its
      // compressed length: the body relayed is longer.
      if (response.headers.has('content-encoding')) answer.delete('content-length');
      if (!answer.has('cache-control')) answer.set('cache-control', 'no-store');
      return new Response(response.body, { status: response.status, headers: answer });
    },
  );
}
