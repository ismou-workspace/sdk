import { generateKeyPairSync, randomUUID } from 'node:crypto';
import {
  type AccountClaims,
  APP_TOKEN,
  type AppManifest,
  CORE_API_PATHS,
  coreIssuerUrl,
  ENTITY_GRANT,
  type EntityPointer,
  formatScope,
  HANDLER_TOKEN_TYPE,
  PROVIDER_TOKEN_TYPE,
  SECURITY_EVENT_TOKEN_TYPE,
  type SecurityEvent,
  type TypePermission,
} from '@ismou-workspace/contracts';
import { Hono } from 'hono';
import { type JWTPayload, SignJWT } from 'jose';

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

/** An app token, as the core signs it for a native client. */
export interface AppTokenOptions {
  /** The account's claims, as its ID token carries them. */
  claims: AccountClaims;
  /** What the account allowed the app (`scope`). */
  permissions: readonly string[];
  /** The native client it was issued to (`client_id`). */
  clientId?: string;
  /** Who it is for: the app under test by default. */
  audience?: string;
  /** Its `typ`: `APP_TOKEN.type` by default. */
  type?: string;
  /** When it expires: in 5 minutes by default. */
  expiresAt?: Date;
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
 * tokens and entity grants while it is enrolled, the manifest endpoint, and the tokens a core
 * signs for an app (security events, provider, handler and app tokens, logout tokens). Give its
 * `fetch` to the platform config.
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
  };

  /** Grants every exchange: a new token, for the scope asked. */
  const grantExchange = (form: URLSearchParams) => ({
    access_token: `entity-grant-${state.exchanges.length}`,
    issued_token_type: ENTITY_GRANT.tokenType,
    token_type: 'Bearer',
    expires_in: ENTITY_GRANT.ttlSeconds,
    scope: form.get('scope') ?? '',
  });

  const sign = (type: string, claims: JWTPayload, audience = appId, expiresAt?: Date) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid, typ: type })
      .setIssuer(issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime(expiresAt ?? '5m')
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
    /** The JWT a native client got for the app by token exchange (`APP_TOKEN`). */
    appToken: ({
      claims,
      permissions,
      clientId = 'ismou-mobile',
      audience,
      type = APP_TOKEN.type,
      expiresAt,
    }: AppTokenOptions) =>
      sign(
        type,
        { ...claims, scope: formatScope(permissions), client_id: clientId },
        audience,
        expiresAt,
      ),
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
