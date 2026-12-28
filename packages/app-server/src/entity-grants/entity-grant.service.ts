import type { EntityGrantTarget, TypePermission } from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import { ResponseBodyError } from 'openid-client';
import type { EntityGrant, OidcClient } from '../oidc/oidc.client.ts';
import type { AppSession } from '../session/app-session.repository.ts';
import type { SessionService } from '../session/session.service.ts';

export interface EntityGrantServiceOptions {
  oidcClient: Pick<OidcClient, 'exchangeEntityGrant'>;
  sessionService: Pick<SessionService, 'current' | 'renew' | 'asClient'>;
}

const signInRequired = () => new HTTPException(401, { message: 'Sign in to continue.' });

/**
 * Entity grants (see docs/architecture/entities/entity-grants.md): the app exchanges the access
 * token of an account's session for one reaching a single entity, which outlives the session (an
 * editor saving a document after its last editor left). Call the core with it through
 * `platform.core.withToken`.
 */
export function createEntityGrantService({
  oidcClient,
  sessionService,
}: EntityGrantServiceOptions) {
  const exchangeOnce = (session: AppSession, target: EntityGrantTarget, permissions: string[]) =>
    sessionService.asClient(() =>
      oidcClient.exchangeEntityGrant(session.accessToken, target, permissions),
    );

  return {
    /**
     * A grant of `permissions` (of the entity's type) on `target`, for the session's account:
     * a 403 when it doesn't reach the entity with them, a 401 once the session is gone.
     */
    async exchange(
      session: AppSession,
      target: EntityGrantTarget,
      permissions: readonly TypePermission[],
    ): Promise<EntityGrant> {
      const current = await sessionService.current(session);
      if (!current) throw signInRequired();
      try {
        return await exchangeOnce(current, target, [...permissions]);
      } catch (error) {
        if (!(error instanceof ResponseBodyError)) throw error;
        if (error.error !== 'invalid_request') {
          // The account doesn't reach the entity with these permissions, or the app lacks them.
          throw new HTTPException(403, { message: error.error_description ?? error.error });
        }
        // `invalid_request` also says the subject token is no good (RFC 8693 §2.2.2): the core
        // refused the session's token before its expiry (it restarted, its grant changed). Once
        // renewed, the exchange is tried again, once: a request malformed fails the same way.
        const renewed = await sessionService.renew(current);
        if (!renewed) throw signInRequired();
        try {
          return await exchangeOnce(renewed, target, [...permissions]);
        } catch (retried) {
          if (retried instanceof ResponseBodyError) {
            throw new HTTPException(403, { message: retried.error_description ?? retried.error });
          }
          throw retried;
        }
      }
    },
  };
}

export type EntityGrantService = ReturnType<typeof createEntityGrantService>;
