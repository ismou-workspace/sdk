import { generateKeyPairSync, randomUUID } from 'node:crypto';
import {
  ACCOUNT_DATA_TOKEN_TYPE,
  type AccountClaims,
  type AccountDataKind,
  type AppManifest,
  type ChangeReport,
  CORE_API_PATHS,
  CORE_CHANGE_PATHS,
  coreIssuerUrl,
  ENTITY_GRANT,
  type EntityPointer,
  formatScope,
  HANDLER_TOKEN_TYPE,
  NATIVE_SESSION,
  type NotificationInput,
  OPENID_SCOPE,
  PROVIDER_TOKEN_TYPE,
  SECURITY_EVENT_TOKEN_TYPE,
  SETTINGS_TOKEN_TYPE,
  type SecurityEvent,
  type SettingsScope,
  type TypePermission,
} from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { type JWTPayload, SignJWT } from 'jose';

/** Longer than the platform's batching of change reports and what resolving them takes, with room for a loaded machine (parallel suites). */
const CHANGE_REPORT_SETTLE_MS = 400;

/** A provider token, as the core mints it for one call. */
export interface ProviderTokenOptions {
  /** The owner of the entities: the token's `sub`. */
  ownerId: string;
  /** The account acting, when it isn't the owner (`act.sub`). */
  actorId?: string;
  /** The consumer app (`client_id`). */
  appId?: string;
  /** The one type permission the call needs. */
  permission: TypePermission;
  /** The shared entity the call stays in. */
  within?: EntityPointer;
}

/** The token the core signs to call one of the app's `server` actions. */
export interface HandlerTokenOptions {
  /** The account the action runs for (the owner, or the account asking): the token's `sub`. */
  subject: string;
  /** The app that asked the core for it (`client_id`). */
  callerAppId?: string;
}

/** The token the core signs to call the app's settings. */
export interface SettingsTokenOptions {
  accountId: string;
  scope: SettingsScope;
  /** The action the core checked the account's password for. */
  confirmed?: string | undefined;
  /** The account administers the platform's apps. */
  administrator?: boolean | undefined;
}

/** The token the core signs to ask about an account's data: one kind of call. */
export interface AccountDataTokenOptions {
  accountId: string;
  kind: AccountDataKind;
}

/** A session code, as the core issues it to a native client for the app (`NATIVE_SESSION`). */
export interface NativeSessionCodeOptions {
  /** The account's claims, as the session's ID token carries them. */
  claims: AccountClaims;
  /** What the account allowed the app (`scope`). */
  permissions: readonly string[];
  /** The `sid` of the session's grant (back-channel logout). */
  sid?: string;
}

export interface TestCoreOptions {
  coreUrl?: string;
  /** The app under test: the audience of what this core signs. */
  appId: string;
  /** Whether the core accepts the app from the start. */
  enrolled?: boolean;
  /** More of the core (its API), served before the rest. */
  routes?: Hono;
  /**
   * Answers a refresh token grant (its form): a token response, or `undefined` to refuse it.
   * By default, every refresh is refused.
   */
  refresh?: (form: URLSearchParams) => Record<string, unknown> | undefined;
  /**
   * Answers an entity grant request (RFC 8693, its form): a token response, or `undefined` to
   * refuse it (`invalid_target`). By default, every exchange is granted.
   */
  exchange?: (form: URLSearchParams) => Record<string, unknown> | undefined;
}

/**
 * A core as an app sees it, in memory: discovery, JWKS, a token endpoint granting the app's own
 * tokens, entity grants and native sessions' codes while it is enrolled, the manifest endpoint,
 * and the tokens a core signs for an app (security events, provider and handler tokens, logout
 * tokens). Give its `fetch` to the platform config.
 */
export function createTestCore({
  coreUrl = 'http://localhost:4000',
  appId,
  enrolled = true,
  routes,
  refresh = () => undefined,
  exchange,
}: TestCoreOptions) {
  const issuer = coreIssuerUrl(coreUrl);
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = randomUUID();
  const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' };
  const state = {
    enrolled,
    appTokens: 0,
    manifests: [] as AppManifest[],
    /** The authorization requests the app pushed (PAR). */
    pushedRequests: [] as URLSearchParams[],
    /** The entity grant requests the app made (token exchange). */
    exchanges: [] as URLSearchParams[],
    /** The session codes the app redeemed, or tried to (token exchange). */
    sessionCodeExchanges: [] as URLSearchParams[],
    /** What the app reported changed (live updates), report by report. */
    changeReports: [] as ChangeReport[],
    /** The notifications the app had sent, those this core refused left out. */
    notifications: [] as NotificationInput[],
    /** What the app took back. */
    clearedNotifications: [] as { accountId: string; tag: string }[],
  };
  /** What the next notifications are answered with, when refused. */
  let notificationRefusal: 404 | 429 | 500 | undefined;
  /** The session codes issued and not yet redeemed. */
  const sessionCodes = new Map<string, NativeSessionCodeOptions>();

  /** Grants every exchange: a new token, for the scope asked. */
  const grantExchange = (form: URLSearchParams) => ({
    access_token: `entity-grant-${state.exchanges.length}`,
    issued_token_type: ENTITY_GRANT.tokenType,
    token_type: 'Bearer',
    expires_in: ENTITY_GRANT.ttlSeconds,
    scope: form.get('scope') ?? '',
  });

  const sign = (type: string, claims: JWTPayload) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid, typ: type })
      .setIssuer(issuer)
      .setAudience(appId)
      .setIssuedAt()
      .setExpirationTime('5m')
      .setJti(randomUUID())
      .sign(privateKey);

  const core = new Hono();
  if (routes) core.route('/', routes);
  core
    .get('/oidc/.well-known/openid-configuration', (context) =>
      context.json({
        issuer,
        authorization_endpoint: `${issuer}/auth`,
        pushed_authorization_request_endpoint: `${issuer}/request`,
        token_endpoint: `${issuer}/token`,
        revocation_endpoint: `${issuer}/token/revocation`,
        end_session_endpoint: `${issuer}/session/end`,
        jwks_uri: `${issuer}/jwks`,
        token_endpoint_auth_methods_supported: ['private_key_jwt'],
        code_challenge_methods_supported: ['S256'],
        authorization_response_iss_parameter_supported: true,
      }),
    )
    .get('/oidc/jwks', (context) => context.json({ keys: [publicJwk] }))
    .post('/oidc/token', async (context) => {
      const form = new URLSearchParams(await context.req.text());
      if (!state.enrolled) return context.json({ error: 'invalid_client' }, 401);
      if (form.get('grant_type') === 'refresh_token') {
        const tokens = refresh(form);
        return tokens ? context.json(tokens) : context.json({ error: 'invalid_grant' }, 400);
      }
      if (
        form.get('grant_type') === NATIVE_SESSION.grantType &&
        form.get('subject_token_type') === NATIVE_SESSION.codeType
      ) {
        state.sessionCodeExchanges.push(form);
        const code = form.get('subject_token') ?? '';
        const session = sessionCodes.get(code);
        // Used once only.
        sessionCodes.delete(code);
        if (!session) return context.json({ error: 'invalid_grant' }, 400);
        const { claims, permissions, sid = 'native-sid' } = session;
        const issued = state.sessionCodeExchanges.length;
        return context.json({
          access_token: `native-access-token-${issued}`,
          refresh_token: `native-refresh-token-${issued}`,
          id_token: await sign('JWT', { ...claims, sid }),
          issued_token_type: NATIVE_SESSION.accessTokenType,
          token_type: 'Bearer',
          expires_in: 600,
          scope: formatScope([OPENID_SCOPE, ...permissions]),
        });
      }
      if (form.get('grant_type') === ENTITY_GRANT.grantType) {
        state.exchanges.push(form);
        const tokens = (exchange ?? grantExchange)(form);
        return tokens ? context.json(tokens) : context.json({ error: 'invalid_target' }, 400);
      }
      state.appTokens += 1;
      return context.json({
        access_token: `app-token-${state.appTokens}`,
        token_type: 'Bearer',
        expires_in: 600,
      });
    })
    .post('/oidc/request', async (context) => {
      if (!state.enrolled) return context.json({ error: 'invalid_client' }, 401);
      state.pushedRequests.push(new URLSearchParams(await context.req.text()));
      return context.json(
        { request_uri: `urn:ietf:params:oauth:request_uri:${randomUUID()}`, expires_in: 60 },
        201,
      );
    })
    .post('/oidc/token/revocation', (context) => context.body(null, 200))
    .put(CORE_API_PATHS.appManifest, async (context) => {
      state.manifests.push((await context.req.json()) as AppManifest);
      return context.body(null, 204);
    })
    .post(CORE_API_PATHS.notifications, async (context) => {
      if (notificationRefusal) return context.body(null, notificationRefusal);
      state.notifications.push((await context.req.json()) as NotificationInput);
      return context.body(null, 202);
    })
    .delete(CORE_API_PATHS.notifications, (context) => {
      const { account = '', tag = '' } = context.req.query();
      state.clearedNotifications.push({ accountId: account, tag });
      return context.body(null, 204);
    })
    .post(CORE_CHANGE_PATHS.reports, async (context) => {
      state.changeReports.push((await context.req.json()) as ChangeReport);
      return context.body(null, 202);
    });

  return {
    state,
    /** Routes requests to the core to this one; anything else is refused. */
    fetch: (async (input, init) => {
      const request = new Request(input, init);
      if (!request.url.startsWith(coreUrl))
        throw new Error(`Unexpected request to ${request.url}.`);
      return core.fetch(request);
    }) as typeof fetch,
    /**
     * Every change the app reported, in order, once the reports made so far reached this core
     * (they leave in batches, a few milliseconds after the change).
     */
    async changes(): Promise<ChangeReport['changes']> {
      await new Promise((settle) => setTimeout(settle, CHANGE_REPORT_SETTLE_MS));
      return state.changeReports.flatMap((report) => report.changes);
    },
    /** Forgets the changes reported so far (once settled), to look at the next step's alone. */
    async clearChanges(): Promise<void> {
      await new Promise((settle) => setTimeout(settle, CHANGE_REPORT_SETTLE_MS));
      state.changeReports.length = 0;
    },
    /** Every notification from now on is refused with `status`; `undefined` accepts again. */
    refuseNotifications: (status: 404 | 429 | 500 | undefined) => {
      notificationRefusal = status;
    },
    enroll: () => {
      state.enrolled = true;
    },
    revoke: () => {
      state.enrolled = false;
    },
    /** A Security Event Token, as the core pushes it. */
    securityEvent: (event: SecurityEvent, subject: string) =>
      sign(SECURITY_EVENT_TOKEN_TYPE, { sub: subject, events: { [event]: {} } }),
    /** The access token the core mints to call the app as a provider. */
    providerToken: ({
      ownerId,
      actorId,
      appId: consumerId = 'calendar',
      permission,
      within,
    }: ProviderTokenOptions) =>
      sign(PROVIDER_TOKEN_TYPE, {
        sub: ownerId,
        client_id: consumerId,
        scope: permission,
        ...(actorId && actorId !== ownerId ? { act: { sub: actorId } } : {}),
        ...(within ? { within } : {}),
      }),
    /** The token the core signs to call one of the app's `server` actions. */
    handlerToken: ({ subject, callerAppId = 'drive' }: HandlerTokenOptions) =>
      sign(HANDLER_TOKEN_TYPE, { sub: subject, client_id: callerAppId }),
    settingsToken: ({ accountId, scope, confirmed, administrator }: SettingsTokenOptions) =>
      sign(SETTINGS_TOKEN_TYPE, {
        sub: accountId,
        scope,
        ...(confirmed && { confirmed }),
        ...(administrator && { administrator }),
      }),
    accountDataToken: ({ accountId, kind }: AccountDataTokenOptions) =>
      sign(ACCOUNT_DATA_TOKEN_TYPE, { sub: accountId, scope: kind }),
    /**
     * A session code a native client got for the app (`NATIVE_SESSION`): the app redeems it
     * once, for a grant of the account.
     */
    nativeSessionCode(options: NativeSessionCodeOptions): string {
      const code = `native-session-code-${randomUUID()}`;
      sessionCodes.set(code, options);
      return code;
    },
    /** An OIDC back-channel logout token for the core session `sid`. */
    logoutToken: (sid: string, accountId: string) =>
      sign('logout+jwt', {
        sub: accountId,
        sid,
        events: { 'http://schemas.openid.net/event/backchannel-logout': {} },
      }),
    /** A token signed by another key: what an impostor would send. */
    forgedSecurityEvent(event: SecurityEvent, subject: string) {
      const { privateKey: otherKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
      return new SignJWT({ sub: subject, events: { [event]: {} } })
        .setProtectedHeader({ alg: 'RS256', kid, typ: SECURITY_EVENT_TOKEN_TYPE })
        .setIssuer(issuer)
        .setAudience(appId)
        .setIssuedAt()
        .setExpirationTime('5m')
        .sign(otherKey);
    },
  };
}

export type TestCore = ReturnType<typeof createTestCore>;
