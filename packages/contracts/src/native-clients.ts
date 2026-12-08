import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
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
  /**
   * The enrolled apps whose own API it calls, through native sessions (`NATIVE_SESSION`). The
   * account allows them what they ask for on the client's consent screen.
   */
  apps: z.array(AppIdSchema).max(16).optional(),
  /** Where the authorization server sends the browser back to the device. */
  redirectUris: z.array(NativeRedirectUriSchema).min(1).max(8),
});

export type NativeClientManifest = z.infer<typeof NativeClientManifestSchema>;

/**
 * Native sessions: how a native client calls an app's own API (Artemis, the assistant) for an
 * account, with an app session of that app as a browser has one. Two token exchanges (RFC 8693)
 * of `ENTITY_GRANT`'s grant type, told apart by their parameters:
 *
 * 1. The native client exchanges an account's access token it holds (`subject_token_type` an
 *    access token, `audience` the app's id) for a **session code**: opaque, for that app alone,
 *    used once, lasting `codeTtlSeconds`.
 * 2. It posts the code to the app (`APP_PROTOCOL_PATHS.nativeSessions`). The app's server, as
 *    itself (`private_key_jwt`), exchanges it (`subject_token_type` a session code) for tokens of
 *    its own for the account: access, refresh and ID tokens, like a sign-in's, in a grant bound
 *    to the native client's. It keeps them in an app session, and answers the native client that
 *    session's token, sent as `Authorization: Bearer` from then on.
 *
 * The native client's grant ending (the account removed from the device, revoked, expired) ends
 * the grants of its sessions: the core tells each app (back-channel logout, their `sid`).
 */
export const NATIVE_SESSION = {
  grantType: 'urn:ietf:params:oauth:grant-type:token-exchange',
  /** `subject_token_type` of the first exchange: the account's access token the client holds. */
  accessTokenType: 'urn:ietf:params:oauth:token-type:access_token',
  /**
   * `issued_token_type` of the first exchange (and `requested_token_type`, when sent),
   * `subject_token_type` of the second: a session code.
   */
  codeType: 'urn:ismou:params:oauth:token-type:native-session-code',
  /** The first exchange's parameter naming the app: its id (RFC 8693's `audience`). */
  audienceParam: 'audience',
  /** How long a session code lasts. */
  codeTtlSeconds: 60,
} as const;

/** `POST APP_PROTOCOL_PATHS.nativeSessions`: the session code a native client got for the app. */
export const NativeSessionRequestSchema = z.object({
  code: z.string().min(1).max(200),
});

export type NativeSessionRequest = z.infer<typeof NativeSessionRequestSchema>;

/**
 * The app session opened for a native client: its token (`Authorization: Bearer`), until when
 * it lasts at most. A `401` before then means it ended: the client opens another.
 */
export const NativeSessionSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.iso.datetime(),
});

export type NativeSession = z.infer<typeof NativeSessionSchema>;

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
