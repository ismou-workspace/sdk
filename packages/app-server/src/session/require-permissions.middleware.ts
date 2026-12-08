import { type Account, type DelegablePermission, hasPermissions } from '@ismou-workspace/contracts';
import type { HttpOnlyCookie } from '@ismou-workspace/server-kit';
import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import type { AppSession } from './app-session.repository.ts';
import type { SessionService } from './session.service.ts';

/** Hono environment of routes guarded by `requirePermissions`. */
export interface RequirePermissionsEnv {
  Variables: {
    current: {
      account: Account;
      /**
       * The app the request comes through (a manifest id). Today always this app, reached from
       * its own web client or by a native client (a native session); another app calling this
       * API would be recorded under its own id.
       */
      appId: string;
      /** Permissions granted to this app for the signed-in account. */
      permissions: DelegablePermission[];
      /** The account administers the platform's apps: it may change this one's settings. */
      administrator: boolean;
    };
    /**
     * The app session behind the request, a browser's or a native client's: calls to the core
     * on the account's behalf use it.
     */
    appSession: AppSession;
  };
}

export interface RequirePermissionsOptions {
  /** This app's manifest id. */
  appId: string;
  sessionService: Pick<SessionService, 'resolve'>;
  sessionCookie: HttpOnlyCookie;
}

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

/**
 * The token of the request's app session: a native client's (`Authorization: Bearer`, see
 * `NATIVE_SESSION`), else a browser's (its cookie). A request carrying a Bearer token is
 * authenticated by it alone: its cookies are ignored.
 */
export function readSessionToken(context: Context, sessionCookie: HttpOnlyCookie) {
  const bearer = context.req.header('Authorization')?.match(BEARER_PATTERN)?.[1];
  return bearer ?? sessionCookie.read(context);
}

/**
 * Guards routes: the account of the app session (a browser's cookie, or a native client's
 * Bearer token) must hold every permission required.
 */
export function createRequirePermissions({
  appId,
  sessionService,
  sessionCookie,
}: RequirePermissionsOptions) {
  return (...required: DelegablePermission[]) =>
    createMiddleware<RequirePermissionsEnv>(async (context, next) => {
      const session = await sessionService.resolve(readSessionToken(context, sessionCookie));
      if (!session) throw new HTTPException(401, { message: 'Sign in to continue.' });
      if (!hasPermissions(session.permissions, required)) {
        throw new HTTPException(403, { message: 'This action requires a permission you lack.' });
      }
      context.set('current', {
        account: session.account,
        appId,
        permissions: session.permissions,
        administrator: session.administrator,
      });
      context.set('appSession', session);
      await next();
    });
}

export type RequirePermissions = ReturnType<typeof createRequirePermissions>;

/**
 * Guards the app's own settings: a signed-in account administering the platform's apps
 * (`admin:apps:write` in the core, as its ID token says), whatever the app was granted.
 */
export function createRequireAdministrator(requirePermissions: RequirePermissions) {
  const signedIn = requirePermissions();
  return createMiddleware<RequirePermissionsEnv>((context, next) =>
    signedIn(context, async () => {
      if (!context.get('current').administrator) {
        throw new HTTPException(403, { message: 'Only an administrator can change this.' });
      }
      await next();
    }),
  );
}
