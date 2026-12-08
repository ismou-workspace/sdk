import {
  APP_PROTOCOL_PATHS,
  type AppManifest,
  type AppSessionState,
  appBasePath,
  appEndpoint,
  CORE_PROTOCOL_PATHS,
  type NativeSession,
  NativeSessionRequestSchema,
  RETURN_TO_PARAM,
  type SignOutResponse,
  sanitizeReturnPath,
} from '@ismou-workspace/contracts';
import { validate } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { EnrollmentService } from '../enrollment/enrollment.service.ts';
import { AuthorizationDeniedError, type OidcClient } from '../oidc/oidc.client.ts';
import type { PlatformConfig } from '../platform.config.ts';
import type { AppCookies } from './app.cookies.ts';
import { readSessionToken } from './require-permissions.middleware.ts';
import type { SessionService } from './session.service.ts';

/** The event a logout token carries (OpenID Connect Back-Channel Logout 1.0). */
const BACK_CHANNEL_LOGOUT_EVENT = 'http://schemas.openid.net/event/backchannel-logout';

export interface SessionRoutesOptions {
  config: PlatformConfig;
  manifest: () => Promise<AppManifest>;
  enrollment: Pick<EnrollmentService, 'isEnrolled'>;
  sessionService: SessionService;
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>;
  cookies: AppCookies;
}

/**
 * Endpoints the app web client uses (session state, sign-in flow, sign-out), native clients'
 * sessions, and the core's back-channel logout.
 */
export function createSessionRoutes({
  config,
  manifest,
  enrollment,
  sessionService,
  oidcClient,
  cookies,
}: SessionRoutesOptions) {
  const basePath = appBasePath(config.appUrl);
  /** A return path on the origin, kept within the app (its base path), else the app's root. */
  const withinApp = (path: string) =>
    path === basePath || path.startsWith(`${basePath}/`) ? path : `${basePath}/`;

  return (
    new Hono()
      .get(APP_PROTOCOL_PATHS.session, async (context) => {
        context.header('Cache-Control', 'no-store');
        if (!(await enrollment.isEnrolled())) {
          return context.json({
            status: 'unenrolled',
            manifest: await manifest(),
            coreUrl: config.coreUrl,
          } satisfies AppSessionState);
        }
        const session = await sessionService.resolve(readSessionToken(context, cookies.session));
        if (!session) {
          return context.json({
            status: 'unauthenticated',
            signInUrl: appEndpoint(config.appUrl, APP_PROTOCOL_PATHS.signIn),
          } satisfies AppSessionState);
        }
        return context.json({
          status: 'authenticated',
          appId: config.manifest.id,
          account: session.account,
          permissions: session.permissions,
          preferences: session.preferences,
          administrator: session.administrator,
          coreUrl: config.coreUrl,
        } satisfies AppSessionState);
      })

      .get(APP_PROTOCOL_PATHS.signIn, async (context) => {
        // Not enrolled: the web client shows the manifest from the session state.
        if (!(await enrollment.isEnrolled())) return context.redirect(`${config.appUrl}/`);
        const returnPath = withinApp(sanitizeReturnPath(context.req.query(RETURN_TO_PARAM)));
        const { authorizationUrl, state } = await sessionService.startSignIn(returnPath);
        cookies.signIn.write(context, state);
        return context.redirect(authorizationUrl);
      })

      .get(APP_PROTOCOL_PATHS.callback, async (context) => {
        const browserState = cookies.signIn.read(context);
        cookies.signIn.clear(context);
        // The redirect URI is derived from the public app URL, whatever proxy sits in front.
        const { search } = new URL(context.req.url);
        const callbackUrl = new URL(
          appEndpoint(config.appUrl, `${APP_PROTOCOL_PATHS.callback}${search}`),
        );
        try {
          const { token, returnPath } = await sessionService.completeSignIn(
            browserState,
            callbackUrl,
          );
          cookies.session.write(context, token);
          return context.redirect(returnPath);
        } catch (error) {
          // The account would rather not use the app: back to the platform.
          if (error instanceof AuthorizationDeniedError) {
            return context.redirect(new URL(CORE_PROTOCOL_PATHS.accountPage, config.coreUrl).href);
          }
          throw error;
        }
      })

      .post(APP_PROTOCOL_PATHS.signOut, async (context) => {
        const redirectTo = await sessionService.signOut(cookies.session.read(context));
        cookies.session.clear(context);
        return context.json({ redirectTo } satisfies SignOutResponse);
      })

      // Authenticated by the session code alone: no cookie is read or set.
      .post(
        APP_PROTOCOL_PATHS.nativeSessions,
        validate('json', NativeSessionRequestSchema),
        async (context) => {
          context.header('Cache-Control', 'no-store');
          const { token, expiresAt } = await sessionService.openNativeSession(
            context.req.valid('json').code,
          );
          return context.json(
            { token, expiresAt: expiresAt.toISOString() } satisfies NativeSession,
            201,
          );
        },
      )

      .post(APP_PROTOCOL_PATHS.backChannelLogout, async (context) => {
        context.header('Cache-Control', 'no-store');
        const form = await context.req.parseBody();
        const logoutToken = form.logout_token;
        if (typeof logoutToken !== 'string') {
          throw new HTTPException(400, { message: 'Expected a logout token.' });
        }
        const claims = await oidcClient.verifyCoreToken(logoutToken);
        const events = claims.events as Record<string, unknown> | undefined;
        if (
          !events?.[BACK_CHANNEL_LOGOUT_EVENT] ||
          'nonce' in claims ||
          typeof claims.sid !== 'string'
        ) {
          throw new HTTPException(400, { message: 'Not a logout token.' });
        }
        sessionService.endCoreSession(claims.sid);
        return context.body(null, 200);
      })
  );
}
