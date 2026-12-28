import { type AppManifest, CORE_API_PATHS } from '@ismou-workspace/contracts';
import type { Logger } from '@ismou-workspace/server-kit';
import { HTTPException } from 'hono/http-exception';
import { type AppToken, InvalidClientError, type OidcClient } from '../oidc/oidc.client.ts';
import type { PlatformConfig } from '../platform.config.ts';
import type { AppSessionRepository } from '../session/app-session.repository.ts';
import type { AppSignInAttemptRepository } from '../session/app-sign-in-attempt.repository.ts';

/** While unenrolled, the core is asked at most this often (the manifest page polls). */
const ENROLLMENT_PROBE_INTERVAL_MS = 5 * 1000;
/** An app token is renewed slightly before it expires. */
const APP_TOKEN_MARGIN_MS = 30 * 1000;

export interface EnrollmentServiceOptions {
  config: PlatformConfig;
  oidcClient: Pick<OidcClient, 'requestAppToken'>;
  manifest: () => Promise<AppManifest>;
  sessions: Pick<AppSessionRepository, 'deleteAll'>;
  signInAttempts: Pick<AppSignInAttemptRepository, 'deleteAll'>;
  /** Where a manifest the core refused is logged. */
  logger: Logger;
}

/**
 * Whether the core accepts this app, learnt by asking it for a `client_credentials` token: the
 * app stores nothing about its enrollment but its key (see docs/architecture/enrollment.md).
 * The token it gets is the one the app calls the core with, as itself.
 */
export function createEnrollmentService({
  config,
  oidcClient,
  manifest,
  sessions,
  signInAttempts,
  logger,
}: EnrollmentServiceOptions) {
  let appToken: AppToken | undefined;
  /** Whether the core last accepted the app: a refusal then means it was revoked meanwhile. */
  let enrolled = false;
  /** When the core last said it does not know the app. */
  let refusedAt: number | undefined;
  /** Whether the manifest went to the core since the app started or was enrolled again. */
  let manifestSent = false;
  let pending: Promise<AppToken | undefined> | undefined;

  /** Sends the manifest to the core, which applies it or keeps it for an administrator. */
  async function sendManifest(token: string): Promise<void> {
    try {
      const response = await (config.fetch ?? fetch)(
        new URL(CORE_API_PATHS.appManifest, config.coreUrl),
        {
          method: 'PUT',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: JSON.stringify(await manifest()),
        },
      );
      if (!response.ok) {
        logger.error({ status: response.status }, 'The core refused the app manifest');
      }
    } catch (error) {
      logger.error({ err: error }, 'The core is unreachable: manifest not sent');
    }
  }

  /** Forgets the enrollment: sessions and pending sign-ins belong to the revoked client. */
  function forget(): void {
    appToken = undefined;
    enrolled = false;
    refusedAt = Date.now();
    manifestSent = false;
    sessions.deleteAll();
    signInAttempts.deleteAll();
  }

  async function requestToken(): Promise<AppToken | undefined> {
    try {
      const token = await oidcClient.requestAppToken();
      appToken = token;
      enrolled = true;
      refusedAt = undefined;
      if (!manifestSent) {
        manifestSent = true;
        void sendManifest(token.accessToken);
      }
      return token;
    } catch (error) {
      if (!(error instanceof InvalidClientError)) {
        logger.error({ err: error }, 'The core could not grant the app token');
        throw new HTTPException(502, { message: 'The core is unreachable.' });
      }
      // Revoked since the last token (expired, or refused and dropped by `renewAppToken`): what
      // belonged to the client goes. Already unenrolled: no need to clear anything again, only
      // to wait before asking again.
      if (enrolled) forget();
      else refusedAt = Date.now();
      return undefined;
    }
  }

  /** A valid app token, or `undefined` while the app is not enrolled. One request at a time. */
  async function currentToken(): Promise<AppToken | undefined> {
    const now = Date.now();
    if (appToken && appToken.expiresAt.getTime() - APP_TOKEN_MARGIN_MS > now) return appToken;
    if (refusedAt !== undefined && now - refusedAt < ENROLLMENT_PROBE_INTERVAL_MS) return undefined;
    pending ??= requestToken().finally(() => {
      pending = undefined;
    });
    return pending;
  }

  return {
    async isEnrolled(): Promise<boolean> {
      return (await currentToken()) !== undefined;
    },

    /** The app's own access token; `undefined` while it is not enrolled. */
    async appToken(): Promise<string | undefined> {
      return (await currentToken())?.accessToken;
    },

    /** The core refused the app token before its expiry: get another one. */
    async renewAppToken(refused: string): Promise<string | undefined> {
      if (appToken?.accessToken === refused) appToken = undefined;
      return (await currentToken())?.accessToken;
    },

    /** The core revoked the app, or does not know it any more (`invalid_client`). */
    forget,
  };
}

export type EnrollmentService = ReturnType<typeof createEnrollmentService>;
