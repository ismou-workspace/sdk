import { APP_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { type Env, Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { createErrorHandler, handleNotFound } from './error-handling.ts';
import type { Logger } from './logger.ts';
import { createRequestLogging } from './request-logging.middleware.ts';
import { requireOwnOrigin } from './same-origin.middleware.ts';
import { mountSinglePageApp, type SinglePageAppOptions } from './single-page-app.ts';

export interface ApiAppOptions {
  /**
   * Public URL of the server, an origin: the only one allowed to send cookie-authenticated
   * mutations.
   */
  publicUrl: string;
  /** Feature routes, each mounted at `/`. */
  // biome-ignore lint/suspicious/noExplicitAny: each sub-app carries its own env and schema types.
  routes: readonly Hono<any, any, any>[];
  /** The built web client and the path prefixes it must never answer. Omitted in tests. */
  webClient?: Pick<SinglePageAppOptions, 'root' | 'serverPrefixes' | 'pages'>;
  /**
   * Path prefixes of public resources other origins display (e.g. icons shown by the app
   * switcher of another app). They get `Cross-Origin-Resource-Policy: cross-origin`; every other
   * response keeps `same-origin`. Every app's icon is always included.
   */
  crossOriginResources?: readonly string[];
  /**
   * Path prefixes under `/api/` of server-to-server routes authenticated by credentials a browser
   * never attaches on its own (a JWT in the body). No cross-site form can forge such requests,
   * and they carry no `Origin`: CSRF protection is skipped for them. Requests carrying a Bearer
   * token skip it wherever they go.
   */
  csrfExemptPrefixes?: readonly string[];
  /**
   * Pages other origins may frame (an assistant's page, framed by every app): responses under
   * `paths` drop `X-Frame-Options` and allow `frame-ancestors 'self'` and the origins
   * `ancestors` gives (read at each response: the app caches them). Every other response keeps
   * its headers: no other page can be framed.
   */
  embeddable?: { paths: readonly string[]; ancestors: () => Promise<readonly string[]> };
  /**
   * The server's logger: every request gets one line, unexpected errors get their stack.
   * Without one (tests), requests are not logged.
   */
  logger?: Logger;
}

const sameOriginHeaders = secureHeaders();
/** An `Authorization: Bearer` header: browsers never send one on their own (Basic, they may). */
const BEARER_PATTERN = /^Bearer\s+\S+$/i;
const crossOriginHeaders = secureHeaders({ crossOriginResourcePolicy: 'cross-origin' });

/** An origin fit for a `frame-ancestors` source: nothing that could end the directive. */
const FRAME_ANCESTOR_PATTERN = /^https?:\/\/[A-Za-z0-9.\-[\]:]+$/;

/** `frame-ancestors 'self'` and the origins given, those that are origins. */
export function frameAncestorsDirective(origins: readonly string[]): string {
  const sources = [...new Set(origins.filter((origin) => FRAME_ANCESTOR_PATTERN.test(origin)))];
  return ["frame-ancestors 'self'", ...sources].join(' ');
}

/**
 * The HTTP stack every API shares: request logging, secure headers, CSRF protection of
 * `/api/*` (requests authenticated by cookies), the feature routes, the web client, and JSON
 * errors.
 */
export function createApiApp<AppEnv extends Env = Env>({
  publicUrl,
  routes,
  webClient,
  crossOriginResources = [],
  csrfExemptPrefixes = [],
  embeddable,
  logger,
}: ApiAppOptions) {
  const publicPrefixes = [APP_PROTOCOL_PATHS.icon, ...crossOriginResources];
  const isCrossOriginResource = (path: string) =>
    publicPrefixes.some((prefix) => path.startsWith(prefix));

  const app = new Hono<AppEnv>();
  if (logger) app.use(...createRequestLogging(logger));
  if (embeddable) {
    const isEmbeddable = (path: string) =>
      embeddable.paths.some((page) => path === page || path.startsWith(`${page}/`));
    // Around the secure headers: it changes what they set on the response.
    app.use(async (context, next) => {
      await next();
      if (!isEmbeddable(context.req.path)) return;
      const ancestors = await embeddable.ancestors().catch(() => []);
      const directive = frameAncestorsDirective(ancestors);
      const policy = context.res.headers.get('content-security-policy');
      context.res.headers.delete('x-frame-options');
      context.res.headers.set(
        'content-security-policy',
        policy ? `${policy}; ${directive}` : directive,
      );
    });
  }
  app.use((context, next) =>
    isCrossOriginResource(context.req.path)
      ? crossOriginHeaders(context, next)
      : sameOriginHeaders(context, next),
  );
  const csrfProtection = requireOwnOrigin(new URL(publicUrl).origin);
  // The core's back-channel logout is a form post from a server, without an Origin: it is
  // authenticated by the logout token the core signs, never by cookies. So are its calls to
  // what an app provides (a DELETE has no body, hence no JSON type), with a provider token.
  const exempt = [
    APP_PROTOCOL_PATHS.backChannelLogout,
    APP_PROTOCOL_PATHS.providedEntities.replace(/:type$/, ''),
    // The core's calls to the app's server actions, authenticated by the handler token it signs.
    APP_PROTOCOL_PATHS.handledAction.replace(/:type\/:action$/, ''),
    // A native client opening a session: authenticated by the session code alone, no cookie
    // read or set.
    APP_PROTOCOL_PATHS.nativeSessions,
    // The core's calls about settings and an account's data: a token of the core each.
    APP_PROTOCOL_PATHS.settingsOverview.replace(/:scope$/, ''),
    APP_PROTOCOL_PATHS.usage,
    APP_PROTOCOL_PATHS.export,
    APP_PROTOCOL_PATHS.emptyTrash,
    ...csrfExemptPrefixes,
  ];
  // A request carrying a Bearer token (a native client's session, a token of the core) is
  // authenticated by it, not by cookies: no cross-site form can add one, and native clients send
  // no `Origin`.
  const isCsrfExempt = (path: string, authorization = '') =>
    BEARER_PATTERN.test(authorization) || exempt.some((prefix) => path.startsWith(prefix));
  app.use('/api/*', (context, next) =>
    isCsrfExempt(context.req.path, context.req.header('Authorization'))
      ? next()
      : csrfProtection(context, next),
  );
  for (const featureRoutes of routes) app.route('/', featureRoutes);
  if (webClient) mountSinglePageApp(app, webClient);
  app.onError(createErrorHandler(logger));
  app.notFound(handleNotFound);
  return app;
}
