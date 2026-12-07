import {
  type Account,
  APP_ADMINISTRATOR_CLAIM,
  APP_TOKEN,
  AppTokenClaimsSchema,
  coveredPermissions,
  type DeclarablePermission,
  type DelegablePermission,
  hasPermissions,
  isDelegablePermission,
  parseScope,
} from '@ismou-workspace/contracts';
import type { HttpOnlyCookie } from '@ismou-workspace/server-kit';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { accountFromClaims } from '../oidc/account-claims.ts';
import type { OidcClient } from '../oidc/oidc.client.ts';
import type { AppSession } from './app-session.repository.ts';
import type { SessionService } from './session.service.ts';

/** Hono environment of routes guarded by `requirePermissions`. */
export interface RequirePermissionsEnv {
  Variables: {
    current: {
      account: Account;
      /**
       * The app the request comes through (a manifest id). Today always this app, reached from
       * its own web client or by a native client; another app calling this API would be recorded
       * under its own id.
       */
      appId: string;
      /** Permissions granted to this app for the signed-in account. */
      permissions: DelegablePermission[];
      /** The account administers the platform's apps: it may change this one's settings. */
      administrator: boolean;
    };
    /**
     * The app session behind the request: calls to the core on the account's behalf need it.
     * Requests of native clients (an app token) have none: they can't call the core for the
     * account.
     */
    appSession: AppSession | undefined;
  };
}

type Current = RequirePermissionsEnv['Variables']['current'];

export interface RequirePermissionsOptions {
  /** This app's manifest id. */
  appId: string;
  /** This app's manifest permissions (`*:read` covering every type): the most an app token gives. */
  permissions: readonly DeclarablePermission[];
  sessionService: SessionService;
  sessionCookie: HttpOnlyCookie;
  /** Verifies the app tokens of native clients. */
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>;
}

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

/**
 * Guards routes: the account of the app session (its cookie), or of the app token a native
 * client sends (`Authorization: Bearer`, see `APP_TOKEN`), must hold every permission required.
 * A request carrying a Bearer token is authenticated by it alone: its cookies are ignored.
 */
export function createRequirePermissions({
  appId,
  permissions: manifestPermissions,
  sessionService,
  sessionCookie,
  oidcClient,
}: RequirePermissionsOptions) {
  /** The account an app token stands for, and what it allowed this app. 401 if invalid. */
  async function fromAppToken(token: string): Promise<Current> {
    const claims = AppTokenClaimsSchema.safeParse(
      await oidcClient.verifyCoreToken(token, APP_TOKEN.type),
    );
    const account = claims.success ? accountFromClaims(claims.data) : undefined;
    if (!claims.success || !account) throw new HTTPException(401, { message: 'Invalid token.' });
    return {
      account,
      appId,
      permissions: coveredPermissions(
        parseScope(claims.data.scope).filter(isDelegablePermission),
        manifestPermissions,
      ),
      administrator: claims.data[APP_ADMINISTRATOR_CLAIM] === true,
    };
  }

  return (...required: DelegablePermission[]) =>
    createMiddleware<RequirePermissionsEnv>(async (context, next) => {
      const token = context.req.header('Authorization')?.match(BEARER_PATTERN)?.[1];
      const session = token ? undefined : await sessionService.resolve(sessionCookie.read(context));
      const current: Current | undefined = token
        ? await fromAppToken(token)
        : session && {
            account: session.account,
            appId,
            permissions: session.permissions,
            administrator: session.administrator,
          };
      if (!current) throw new HTTPException(401, { message: 'Sign in to continue.' });
      if (!hasPermissions(current.permissions, required)) {
        throw new HTTPException(403, { message: 'This action requires a permission you lack.' });
      }
      context.set('current', current);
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
