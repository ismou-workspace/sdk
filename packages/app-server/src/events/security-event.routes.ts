import {
  APP_PROTOCOL_PATHS,
  SECURITY_EVENT_TOKEN_TYPE,
  SECURITY_EVENTS,
  SecurityEventSchema,
} from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AccountDeletionService } from '../account-deletion/account-deletion.service.ts';
import type { EnrollmentService } from '../enrollment/enrollment.service.ts';
import type { OidcClient } from '../oidc/oidc.client.ts';
import type { AppSessionRepository } from '../session/app-session.repository.ts';

export interface SecurityEventRoutesOptions {
  /** This app's id: the audience of the events, and the subject of its revocation. */
  appId: string;
  oidcClient: Pick<OidcClient, 'verifyCoreToken'>;
  enrollment: Pick<EnrollmentService, 'forget'>;
  accountDeletionService: AccountDeletionService;
  sessions: Pick<AppSessionRepository, 'expireGrantsOf'>;
}

/**
 * Where the core pushes Security Event Tokens (RFC 8935): signed by the core for this app, one
 * event each. Handling the same event twice is harmless.
 */
export function createSecurityEventRoutes({
  appId,
  oidcClient,
  enrollment,
  accountDeletionService,
  sessions,
}: SecurityEventRoutesOptions) {
  return new Hono().post(APP_PROTOCOL_PATHS.events, async (context) => {
    const claims = await oidcClient.verifyCoreToken(
      await context.req.text(),
      SECURITY_EVENT_TOKEN_TYPE,
    );
    const events = Object.keys((claims.events as Record<string, unknown> | undefined) ?? {});
    const event = SecurityEventSchema.safeParse(events.length === 1 ? events[0] : undefined);
    if (!event.success || typeof claims.sub !== 'string') {
      throw new HTTPException(400, { message: 'Expected one known security event.' });
    }
    switch (event.data) {
      case SECURITY_EVENTS.accountDeleted:
        await accountDeletionService.forget(claims.sub);
        break;
      case SECURITY_EVENTS.appRevoked:
        if (claims.sub !== appId) throw new HTTPException(400, { message: 'Not this app.' });
        enrollment.forget();
        break;
      case SECURITY_EVENTS.accountUpdated:
        sessions.expireGrantsOf(claims.sub);
        break;
    }
    return context.body(null, 202);
  });
}
