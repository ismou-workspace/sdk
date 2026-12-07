import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
import { AccountClaimsSchema } from './oidc.ts';
import { DelegablePermissionSchema } from './permissions.ts';

/**
 * Native clients: apps installed on a device (the Ismou mobile apps) signing accounts in with the
 * core's authorization server as public clients (RFC 8252). They keep no secret, provide no
 * entity and have no address: they only consume entities, through the core's API, with an
 * account's access token. An administrator enrolls one from its pasted manifest.
 */

/** The OpenID scope a native client asks for to keep a refresh token past the browser session. */
export const OFFLINE_ACCESS_SCOPE = 'offline_access';

/**
 * A redirect URI of a native client: a private-use URI scheme, reverse domain name of something
 * its publisher controls, then a single-slash path (RFC 8252 §7.1): `net.ismou.drive:/oauth`.
 */
export const NativeRedirectUriSchema = z
  .string()
  .max(200)
  .regex(
    /^[a-z][a-z0-9+-]*(\.[a-z0-9+-]+)+:\/(?!\/)[A-Za-z0-9._~/-]*$/,
    'Expected a private-use URI scheme (reverse domain name) and a single-slash path',
  );

/** Everything a core needs to enroll a native client: an administrator pastes it into the core. */
export const NativeClientManifestSchema = z.strictObject({
  kind: z.literal('native'),
  /** Its OAuth `client_id`: one id for apps and native clients alike. */
  id: AppIdSchema,
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(280).optional(),
  /**
   * The most it may ever ask an account for: core permissions and type permissions of types
   * the enrolled apps declare.
   */
  permissions: z.array(DelegablePermissionSchema).min(1),
  /** The enrolled apps whose own API it calls, with app tokens (`APP_TOKEN`). */
  apps: z.array(AppIdSchema).max(16).optional(),
  /** Where the authorization server sends the browser back to the device. */
  redirectUris: z.array(NativeRedirectUriSchema).min(1).max(8),
});

export type NativeClientManifest = z.infer<typeof NativeClientManifestSchema>;

/**
 * App tokens: a native client exchanges an account's access token it holds (RFC 8693) for a JWT
 * the core signs for one app its manifest lists (`apps`), which that app's server accepts as
 * `Authorization: Bearer`. The grant type is entity grants' (`ENTITY_GRANT`): the `audience`
 * parameter tells them apart.
 */
export const APP_TOKEN = {
  grantType: 'urn:ietf:params:oauth:grant-type:token-exchange',
  /** `subject_token_type`: the account's access token the native client holds. */
  subjectTokenType: 'urn:ietf:params:oauth:token-type:access_token',
  /** `issued_token_type`, and `requested_token_type` when sent. */
  issuedTokenType: 'urn:ietf:params:oauth:token-type:jwt',
  /** The token request's parameter naming the app: its id (RFC 8693's `audience`). */
  audienceParam: 'audience',
  /** The JWT's `typ`. */
  type: 'app-access+jwt',
  /** How long the token lasts. */
  ttlSeconds: 10 * 60,
} as const;

/**
 * An app token's claims beyond `iss`, `aud` (the app's id), `exp`, `iat` and `jti`: the account,
 * as an ID token carries it, the permissions it allowed the app (`scope`) and the native client
 * the token was issued to (`client_id`).
 */
export const AppTokenClaimsSchema = AccountClaimsSchema.extend({
  scope: z.string(),
  client_id: AppIdSchema,
});

export type AppTokenClaims = z.infer<typeof AppTokenClaimsSchema>;

/** An enrolled native client, as administrators see it. */
export const EnrolledNativeClientSchema = z.object({
  id: AppIdSchema,
  name: z.string(),
  description: z.string().nullable(),
  permissions: z.array(DelegablePermissionSchema),
  redirectUris: z.array(NativeRedirectUriSchema),
  enrolledAt: z.iso.datetime(),
  /** Ismou's own apps (the Android apps), which every core enrolls: it can't be revoked. */
  builtIn: z.boolean(),
});

export type EnrolledNativeClient = z.infer<typeof EnrolledNativeClientSchema>;

export const EnrolledNativeClientListSchema = z.object({
  clients: z.array(EnrolledNativeClientSchema),
});

export type EnrolledNativeClientList = z.infer<typeof EnrolledNativeClientListSchema>;

/** `POST CORE_API_PATHS.nativeClients`: the pasted manifest. */
export const NativeClientEnrollmentSchema = z.object({
  manifest: NativeClientManifestSchema,
});

export type NativeClientEnrollment = z.infer<typeof NativeClientEnrollmentSchema>;
