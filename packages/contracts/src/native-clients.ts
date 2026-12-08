import { z } from 'zod';

/**
 * Native clients: apps installed on a device (the Ismou mobile apps) signing accounts in with the
 * core's authorization server as public clients (RFC 8252). They keep no secret, provide no
 * entity and have no address: they only consume entities, through the core's API, with an
 * account's access token, and an app's own API through native sessions. A core enrolls them
 * (its built-in Android apps, or a manifest an administrator pastes).
 */

/** The OpenID scope a native client asks for to keep a refresh token past the browser session. */
export const OFFLINE_ACCESS_SCOPE = 'offline_access';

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
