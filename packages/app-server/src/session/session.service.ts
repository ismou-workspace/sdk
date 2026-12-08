import { randomToken, sha256 } from '@ismou-workspace/server-kit';
import { HTTPException } from 'hono/http-exception';
import type { EnrollmentService } from '../enrollment/enrollment.service.ts';
import { InvalidClientError, type OidcClient } from '../oidc/oidc.client.ts';
import type { PlatformConfig } from '../platform.config.ts';
import type { AppSession, AppSessionRepository, SessionGrant } from './app-session.repository.ts';
import type { AppSignInAttemptRepository } from './app-sign-in-attempt.repository.ts';

export const APP_SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
export const APP_SIGN_IN_ATTEMPT_TTL_MS = 10 * 60 * 1000;
/** Tokens are refreshed slightly before expiry so that a request never runs on a dead grant. */
const REFRESH_MARGIN_MS = 30 * 1000;

export interface SessionServiceOptions {
  config: PlatformConfig;
  oidcClient: OidcClient;
  enrollment: Pick<EnrollmentService, 'isEnrolled' | 'forget'>;
  sessions: AppSessionRepository;
  signInAttempts: AppSignInAttemptRepository;
}

const notEnrolled = () => new HTTPException(409, { message: 'This app is not enrolled.' });

export function createSessionService({
  config,
  oidcClient,
  enrollment,
  sessions,
  signInAttempts,
}: SessionServiceOptions) {
  /** One refresh per session at a time: refresh tokens rotate, a second use would be refused. */
  const pendingRefreshes = new Map<string, Promise<AppSession | undefined>>();

  /** Runs a request to the core as the app: `invalid_client` means it was revoked. */
  async function asClient<Result>(request: () => Promise<Result>): Promise<Result> {
    try {
      return await request();
    } catch (error) {
      if (!(error instanceof InvalidClientError)) throw error;
      enrollment.forget();
      throw notEnrolled();
    }
  }

  async function refresh(session: AppSession): Promise<AppSession | undefined> {
    const { refreshToken } = session;
    const grant = refreshToken
      ? await asClient(() => oidcClient.refresh({ ...session, refreshToken }))
      : undefined;
    if (!grant) {
      sessions.delete(session.tokenHash);
      return undefined;
    }
    return sessions.update(session.tokenHash, grant);
  }

  function refreshOnce(session: AppSession): Promise<AppSession | undefined> {
    let pending = pendingRefreshes.get(session.tokenHash);
    if (!pending) {
      pending = refresh(session).finally(() => pendingRefreshes.delete(session.tokenHash));
      pendingRefreshes.set(session.tokenHash, pending);
    }
    return pending;
  }

  /** A stored session, its access token refreshed when about to expire; `undefined` once gone. */
  function fresh(session: AppSession | undefined): Promise<AppSession | undefined> | undefined {
    if (!session) return undefined;
    const now = Date.now();
    if (session.expiresAt.getTime() <= now) {
      sessions.delete(session.tokenHash);
      return undefined;
    }
    if (session.accessTokenExpiresAt.getTime() - REFRESH_MARGIN_MS > now) {
      return Promise.resolve(session);
    }
    return refreshOnce(session);
  }

  /** Stores a session of the grant; returns its opaque token, never stored as it is. */
  function open(grant: SessionGrant): { token: string; expiresAt: Date } {
    const token = randomToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + APP_SESSION_TTL_MS);
    sessions.deleteExpired(now);
    sessions.create({ ...grant, tokenHash: sha256(token), expiresAt });
    return { token, expiresAt };
  }

  return {
    /** Records the attempt; the caller binds its `state` to the browser. */
    async startSignIn(returnPath: string) {
      if (!(await enrollment.isEnrolled())) throw notEnrolled();
      const request = await asClient(() => oidcClient.startAuthorization());
      const now = Date.now();
      signInAttempts.deleteExpired(new Date(now));
      signInAttempts.create({
        state: request.state,
        codeVerifier: request.codeVerifier,
        returnPath,
        expiresAt: new Date(now + APP_SIGN_IN_ATTEMPT_TTL_MS),
      });
      return { authorizationUrl: request.authorizationUrl, state: request.state };
    },

    /**
     * Returns the opaque session token to hand to the browser. Throws
     * `AuthorizationDeniedError` when the account did not allow the app.
     */
    async completeSignIn(browserState: string | undefined, callbackUrl: URL) {
      const attempt = browserState ? signInAttempts.consume(browserState) : undefined;
      if (!attempt || attempt.expiresAt.getTime() <= Date.now()) {
        throw new HTTPException(400, { message: 'Unknown or expired sign-in attempt.' });
      }
      const grant = await asClient(() => oidcClient.completeAuthorization(callbackUrl, attempt));
      const { token } = open(grant);
      return { token, returnPath: attempt.returnPath };
    },

    /**
     * Opens a session for a native client, from the session code it got from the core
     * (`NATIVE_SESSION`): its token, sent as `Authorization: Bearer`, and its end. A code the
     * core refuses is a 401.
     */
    async openNativeSession(code: string): Promise<{ token: string; expiresAt: Date }> {
      if (!(await enrollment.isEnrolled())) throw notEnrolled();
      return open(await asClient(() => oidcClient.exchangeNativeSessionCode(code)));
    },

    async resolve(token: string | undefined): Promise<AppSession | undefined> {
      return token ? fresh(sessions.find(sha256(token))) : undefined;
    },

    /**
     * The session as it is now (another request may have refreshed it since it was resolved),
     * its access token valid for a while yet; `undefined` once it is gone.
     */
    async current(session: AppSession): Promise<AppSession | undefined> {
      return fresh(sessions.find(session.tokenHash));
    },

    /** Runs a request to the core as the app: `invalid_client` makes the app unenrolled. */
    asClient,

    /**
     * Refreshes a session whose access token the core refused before its expiry (the core
     * restarted, the grant changed). `undefined` once the session is gone.
     */
    async renew(refused: AppSession): Promise<AppSession | undefined> {
      // Another request may have renewed it already: its refresh token is spent.
      const current = sessions.find(refused.tokenHash);
      if (!current || current.accessToken !== refused.accessToken) return current;
      return refreshOnce(current);
    },

    /**
     * Ends the app session, revokes its refresh token, and returns where the browser ends its
     * core session (which signs it out of every app).
     */
    async signOut(token: string | undefined): Promise<string> {
      const session = token ? sessions.find(sha256(token)) : undefined;
      if (session) sessions.delete(session.tokenHash);
      if (!(await enrollment.isEnrolled())) return config.appUrl;
      if (session?.refreshToken) {
        // The end of the core session revokes it too: this only makes it immediate.
        await oidcClient.revoke(session.refreshToken).catch(() => undefined);
      }
      return oidcClient.buildSignOutUrl(session?.idToken);
    },

    /** Back-channel logout: the core ended one of its sessions. */
    endCoreSession(sid: string): void {
      sessions.deleteBySid(sid);
    },
  };
}

export type SessionService = ReturnType<typeof createSessionService>;
