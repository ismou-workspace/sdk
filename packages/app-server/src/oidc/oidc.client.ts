import {
  AccountClaimsSchema,
  APP_ADMINISTRATOR_CLAIM,
  appRedirectUri,
  coreIssuerUrl,
  coveredPermissions,
  DEFAULT_LOCALE,
  ENTITY_GRANT,
  type EntityGrantTarget,
  formatScope,
  isDelegablePermission,
  NATIVE_SESSION,
  OPENID_SCOPE,
  parseScope,
} from '@ismou-workspace/contracts';
import { HTTPException } from 'hono/http-exception';
import {
  createRemoteJWKSet,
  type JWTPayload,
  customFetch as joseCustomFetch,
  jwtVerify,
} from 'jose';
import {
  AuthorizationResponseError,
  allowInsecureRequests,
  authorizationCodeGrant,
  buildAuthorizationUrlWithPAR,
  buildEndSessionUrl,
  type Configuration,
  calculatePKCECodeChallenge,
  clientCredentialsGrant,
  customFetch,
  discovery,
  genericGrantRequest,
  PrivateKeyJwt,
  ResponseBodyError,
  randomPKCECodeVerifier,
  randomState,
  refreshTokenGrant,
  type TokenEndpointResponse,
  type TokenEndpointResponseHelpers,
  tokenRevocation,
} from 'openid-client';
import type { AppKey } from '../keys/app-key.repository.ts';
import type { PlatformConfig } from '../platform.config.ts';
import type { SessionGrant } from '../session/app-session.repository.ts';
import { accountFromClaims, preferencesFromClaims } from './account-claims.ts';

type TokenResponse = TokenEndpointResponse & TokenEndpointResponseHelpers;

export interface AuthorizationRequest {
  authorizationUrl: string;
  state: string;
  codeVerifier: string;
}

/** An access token of the app itself (`client_credentials`), for its own calls to the core. */
export interface AppToken {
  accessToken: string;
  expiresAt: Date;
}

/** An access token of the app for an account, limited to one entity (an entity grant). */
export interface EntityGrant {
  accessToken: string;
  expiresAt: Date;
}

/** The account refused to allow the app (`access_denied`): nothing went wrong. */
export class AuthorizationDeniedError extends Error {
  override readonly name = 'AuthorizationDeniedError';
}

/** The core does not know this client (any more): the app is not enrolled. */
export class InvalidClientError extends Error {
  override readonly name = 'InvalidClientError';
}

export interface OidcClientOptions {
  config: PlatformConfig;
  appKey: Promise<AppKey>;
}

const isInvalidClient = (error: unknown) =>
  error instanceof ResponseBodyError && error.error === 'invalid_client';

/**
 * The app as an OAuth 2.1 / OpenID Connect client of its core (`openid-client`): it
 * authenticates with its key (`private_key_jwt`), pushes its authorization requests (PAR) with
 * PKCE, and verifies what the core signs (security events, logout and provider tokens) against
 * the core's JWKS. Throws `InvalidClientError` whenever the core does not know it.
 */
export function createOidcClient({ config, appKey }: OidcClientOptions) {
  const { appUrl, coreUrl, manifest } = config;
  const issuer = new URL(coreIssuerUrl(coreUrl));
  const redirectUri = appRedirectUri(appUrl);
  // `*:read` goes as it is: the core expands it over the types enrolled.
  const scope = `${OPENID_SCOPE} ${formatScope(manifest.permissions)}`;
  let cached: Promise<Configuration> | undefined;
  let coreKeys: ReturnType<typeof createRemoteJWKSet> | undefined;

  async function discover(): Promise<Configuration> {
    const { privateKey, kid } = await appKey;
    return discovery(issuer, manifest.id, undefined, PrivateKeyJwt({ key: privateKey, kid }), {
      // Development cores run on plain http://localhost; production issuers stay https-only.
      execute: issuer.protocol === 'http:' ? [allowInsecureRequests] : [],
      ...(config.fetch && { [customFetch]: config.fetch }),
    });
  }

  /** Discovery is cached, and redone after a failure. */
  function configuration(): Promise<Configuration> {
    if (!cached) {
      const pending = discover();
      pending.catch(() => {
        if (cached === pending) cached = undefined;
      });
      cached = pending;
    }
    return cached;
  }

  /** Runs a request authenticated as the app, telling `invalid_client` apart. */
  async function asClient<Result>(request: (configuration: Configuration) => Promise<Result>) {
    try {
      return await request(await configuration());
    } catch (error) {
      if (isInvalidClient(error)) throw new InvalidClientError('The core does not know this app.');
      throw error;
    }
  }

  /** Maps a token response; fields a refresh response may omit fall back to `previous`. */
  function toSessionGrant(tokens: TokenResponse, previous?: SessionGrant): SessionGrant {
    const claims = tokens.claims();
    const parsedClaims = claims && AccountClaimsSchema.safeParse(claims);
    const claimedAccount = parsedClaims?.success ? accountFromClaims(parsedClaims.data) : undefined;
    if (parsedClaims && !claimedAccount) {
      throw new HTTPException(502, {
        message: 'The core issued an ID token without account claims.',
      });
    }
    // A refreshed ID token carries the account as it is now (name, email, avatar, language).
    const account = claimedAccount ?? previous?.account;
    const preferences = parsedClaims?.success
      ? preferencesFromClaims(parsedClaims.data)
      : (previous?.preferences ?? { locale: DEFAULT_LOCALE });
    const administrator = parsedClaims?.success
      ? parsedClaims.data[APP_ADMINISTRATOR_CLAIM] === true
      : (previous?.administrator ?? false);
    const idToken = tokens.id_token ?? previous?.idToken;
    const sid = typeof claims?.sid === 'string' ? claims.sid : previous?.sid;
    if (!account || !idToken || !sid) {
      throw new HTTPException(502, { message: 'The core did not issue an ID token.' });
    }
    return {
      account,
      preferences,
      administrator,
      idToken,
      sid,
      permissions:
        tokens.scope === undefined
          ? (previous?.permissions ?? [])
          : // What the manifest declares, `*:read` covering every type's `read`: the core
            // expanded it into the scope, which holds concrete permissions only.
            coveredPermissions(
              parseScope(tokens.scope).filter(isDelegablePermission),
              manifest.permissions,
            ),
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? previous?.refreshToken ?? null,
      accessTokenExpiresAt: new Date(Date.now() + (tokens.expiresIn() ?? 0) * 1000),
    };
  }

  return {
    /** Pushes the authorization request (PAR); the browser goes to the returned URL. */
    async startAuthorization(): Promise<AuthorizationRequest> {
      const state = randomState();
      const codeVerifier = randomPKCECodeVerifier();
      const codeChallenge = await calculatePKCECodeChallenge(codeVerifier);
      const authorizationUrl = await asClient((configuration) =>
        buildAuthorizationUrlWithPAR(configuration, {
          redirect_uri: redirectUri,
          scope,
          state,
          code_challenge: codeChallenge,
          code_challenge_method: 'S256',
        }),
      );
      return { authorizationUrl: authorizationUrl.toString(), state, codeVerifier };
    },

    /** `callbackUrl` must be the public URL the core redirected to (query included). */
    async completeAuthorization(
      callbackUrl: URL,
      { state, codeVerifier }: Pick<AuthorizationRequest, 'state' | 'codeVerifier'>,
    ): Promise<SessionGrant> {
      try {
        const tokens = await asClient((configuration) =>
          authorizationCodeGrant(configuration, callbackUrl, {
            expectedState: state,
            pkceCodeVerifier: codeVerifier,
            idTokenExpected: true,
          }),
        );
        return toSessionGrant(tokens);
      } catch (error) {
        if (error instanceof AuthorizationResponseError && error.error === 'access_denied') {
          throw new AuthorizationDeniedError('The account did not allow this app.');
        }
        if (error instanceof AuthorizationResponseError || error instanceof ResponseBodyError) {
          throw new HTTPException(400, {
            message: `Sign-in refused by the core: ${error.error_description ?? error.error}.`,
          });
        }
        throw error;
      }
    },

    /**
     * Redeems the session code a native client got for this app (`NATIVE_SESSION`): the grant
     * of a sign-in, bound to the client's. A code the core refuses (unknown, used, expired) is
     * a 401.
     */
    async exchangeNativeSessionCode(code: string): Promise<SessionGrant> {
      try {
        const tokens = await asClient((configuration) =>
          genericGrantRequest(configuration, NATIVE_SESSION.grantType, {
            subject_token: code,
            subject_token_type: NATIVE_SESSION.codeType,
          }),
        );
        return toSessionGrant(tokens);
      } catch (error) {
        if (error instanceof ResponseBodyError) {
          throw new HTTPException(401, {
            message: `Session code refused by the core: ${error.error_description ?? error.error}.`,
          });
        }
        throw error;
      }
    },

    /** Returns `undefined` when the core refuses the refresh token (revoked grant). */
    async refresh(
      grant: SessionGrant & { refreshToken: string },
    ): Promise<SessionGrant | undefined> {
      try {
        const tokens = await asClient((configuration) =>
          refreshTokenGrant(configuration, grant.refreshToken),
        );
        return toSessionGrant(tokens, grant);
      } catch (error) {
        if (error instanceof ResponseBodyError) return undefined;
        throw error;
      }
    },

    /** An access token of the app itself. Throws `InvalidClientError` while it is not enrolled. */
    async requestAppToken(): Promise<AppToken> {
      const tokens = await asClient((configuration) => clientCredentialsGrant(configuration));
      return {
        accessToken: tokens.access_token,
        expiresAt: new Date(Date.now() + (tokens.expiresIn() ?? 0) * 1000),
      };
    },

    /**
     * Exchanges an account's access token for an entity grant (RFC 8693): `permissions` of the
     * entity's type, on that entity only. Throws the core's refusal as a `ResponseBodyError`.
     */
    async exchangeEntityGrant(
      subjectToken: string,
      target: EntityGrantTarget,
      permissions: readonly string[],
    ): Promise<EntityGrant> {
      const tokens = await asClient((configuration) =>
        genericGrantRequest(configuration, ENTITY_GRANT.grantType, {
          subject_token: subjectToken,
          subject_token_type: ENTITY_GRANT.tokenType,
          requested_token_type: ENTITY_GRANT.tokenType,
          scope: formatScope(permissions),
          [ENTITY_GRANT.entityParam]: JSON.stringify(target),
        }),
      );
      return {
        accessToken: tokens.access_token,
        expiresAt: new Date(Date.now() + (tokens.expiresIn() ?? 0) * 1000),
      };
    },

    /** Revokes a token at the core (RFC 7009). */
    async revoke(token: string): Promise<void> {
      await asClient((configuration) => tokenRevocation(configuration, token));
    },

    async buildSignOutUrl(idTokenHint?: string): Promise<string> {
      const endSessionUrl = buildEndSessionUrl(await configuration(), {
        post_logout_redirect_uri: appUrl,
        ...(idTokenHint && { id_token_hint: idTokenHint }),
      });
      return endSessionUrl.toString();
    },

    /**
     * Verifies a JWT the core signed for this app (`aud`: its id), of the given `typ` when one
     * is set. Throws `HTTPException(401)` for anything else.
     */
    async verifyCoreToken(token: string, type?: string): Promise<JWTPayload> {
      const metadata = (await configuration()).serverMetadata();
      if (!metadata.jwks_uri) throw new HTTPException(502, { message: 'The core has no JWKS.' });
      coreKeys ??= createRemoteJWKSet(new URL(metadata.jwks_uri), {
        ...(config.fetch && { [joseCustomFetch]: config.fetch }),
      });
      try {
        const { payload } = await jwtVerify(token, coreKeys, {
          issuer: metadata.issuer,
          audience: manifest.id,
          ...(type && { typ: type }),
        });
        return payload;
      } catch {
        throw new HTTPException(401, { message: 'Invalid token.' });
      }
    },
  };
}

export type OidcClient = ReturnType<typeof createOidcClient>;
