import { z } from 'zod';
import {
  EntityTypeDefinitionSchema,
  EntityTypeIdSchema,
  REQUIRED_OPERATIONS,
} from './entity-types.ts';
import {
  DeclarablePermissionSchema,
  isCoveredBy,
  isTypePermission,
  parseTypePermission,
  typePermission,
} from './permissions.ts';
import { WebUrlSchema } from './web-url.ts';

/**
 * Conventions every app follows so that a core can enroll it without knowing it beforehand.
 * Paths are relative to the app URL.
 */
export const APP_PROTOCOL_PATHS = {
  /** GET: the app manifest (`AppManifest`), the one an administrator pastes into the core. */
  manifest: '/.well-known/ismou/app.json',
  /** GET: the app icon (SVG), shown by the core's app switcher. */
  icon: '/.well-known/ismou/icon.svg',
  /**
   * POST: the core pushes security events here (RFC 8935: `Content-Type:
   * application/secevent+jwt`, a signed Security Event Token as body, `202` once handled).
   */
  events: '/.well-known/ismou/events',
  /** GET: session state for the app web client (`AppSessionState`). */
  session: '/api/platform/session',
  /** GET: starts the OAuth sign-in flow (accepts `RETURN_TO_PARAM`). */
  signIn: '/api/platform/sign-in',
  /** GET: the OAuth redirect URI. */
  callback: '/api/platform/callback',
  /** POST: ends the app session (`SignOutResponse`). */
  signOut: '/api/platform/sign-out',
  /**
   * POST `NativeSessionRequest` → `201 NativeSession`: opens an app session for a native client,
   * from the session code it got from the core (`NATIVE_SESSION`).
   */
  nativeSessions: '/api/platform/native-sessions',
  /** POST `logout_token` (form): OIDC back-channel logout, sent by the core. */
  backChannelLogout: '/api/platform/back-channel-logout',
  /**
   * Any method: the relay to the core's API for the app's web client. `<relay>/<path>` is
   * forwarded to the core's `/api/<path>` with the session's access token, for the paths of
   * `CORE_RELAYED_PATHS` only; the request and the answer pass through as they are.
   */
  coreRelay: '/api/core',
  /**
   * What the app provides (`docs/architecture/entities/`), called by the core only, with a
   * provider token: GET (list) → `ProviderEntityList`; POST (create) → `ProviderEntity`.
   */
  providedEntities: '/api/platform/entities/:type',
  /** GET (read), PATCH (update) → `ProviderEntity`; DELETE → 204. Called by the core only. */
  providedEntity: '/api/platform/entities/:type/:entityId',
  /** Any method: one of the type's own operations; its answer passes through the core. */
  providedOperation: '/api/platform/entities/:type/:entityId/operations/:operation',
  /**
   * A web page of an app handling an action on entities of a type (`handles`): other apps' web
   * clients send people there, the entity named in the query (`formatHandleQuery`).
   */
  handle: '/handle/:type/:action',
  /**
   * POST `HandledActionCall` → the action's answer (a picture, for `preview`): a `server`
   * action of the app, called by the core only, with a token it signed for this app.
   */
  handledAction: '/api/platform/handlers/:type/:action',
} as const;

export type AppProtocolPath = (typeof APP_PROTOCOL_PATHS)[keyof typeof APP_PROTOCOL_PATHS];

/** Conventions of the core that apps rely on. Paths are relative to the core URL. */
export const CORE_PROTOCOL_PATHS = {
  /** Page where the signed-in account manages itself (profile, password). */
  accountPage: '/account',
  /** OAuth / OpenID Connect issuer; discovery lives at `<issuer>/.well-known/openid-configuration`. */
  oidcIssuer: '/oidc',
  /**
   * RP-initiated logout (under the issuer): ends the core's OIDC session and tells every app the
   * browser signed in to (back-channel logout).
   */
  endSession: '/oidc/session/end',
} as const;

/** The OAuth issuer identifier of a core. */
export function coreIssuerUrl(coreUrl: string): string {
  return new URL(CORE_PROTOCOL_PATHS.oidcIssuer, coreUrl).toString();
}

/** An app id: also its OAuth `client_id` and the owner of its cookies. */
export const AppIdSchema = z
  .string()
  .regex(/^[a-z][a-z0-9-]{1,31}$/, 'Expected a lowercase slug of 2 to 32 characters');

/** The only signing algorithm of the platform's clients (`private_key_jwt`). */
export const APP_KEY_ALGORITHM = 'ES256';

/**
 * A public signing key of an app (JWK, EC P-256). Strict: a key carrying private parts (`d`)
 * is refused, so a private key can never be published by mistake.
 */
export const AppPublicKeySchema = z.strictObject({
  kty: z.literal('EC'),
  crv: z.literal('P-256'),
  x: z.string().min(1),
  y: z.string().min(1),
  kid: z.string().min(1),
  alg: z.literal(APP_KEY_ALGORITHM),
  use: z.literal('sig'),
});

export type AppPublicKey = z.infer<typeof AppPublicKeySchema>;

/**
 * A path from an app's root (`/icons/document.svg`): the core makes it absolute. Never `//`
 * first: that names another host (`//internal-host/x`), which the core would then fetch.
 */
export const AppPathSchema = z
  .string()
  .max(200)
  .regex(/^\/(?!\/)[A-Za-z0-9._~/-]*$/, 'Expected a path from the app root');

/**
 * A kind of entity an app supports (`kinds` of its manifest), from its type's vocabulary: its
 * icon, and the blank `template` new entities of the kind start from, when the app offers one.
 * Paths are from the app's root. Office supports a `drive.item` of kind `document`: its icon is
 * `/icons/document.svg`, a new one is a copy of `/templates/document.docx`.
 */
export const SupportedKindSchema = z.strictObject({
  kind: z.string().min(1).max(40),
  icon: AppPathSchema,
  template: AppPathSchema.optional(),
});

export type SupportedKind = z.infer<typeof SupportedKindSchema>;

/** What an app offering itself as the assistant declares: the page the dock frames. */
export const AppAssistantSchema = z.strictObject({
  embed: AppPathSchema,
});

export type AppAssistant = z.infer<typeof AppAssistantSchema>;

/**
 * How an app shows where it is the provider of a type (a drive's space, a group of calendars):
 * its own `name` and `icon` (a path from its root) there, instead of the app's. The Google
 * bridge is "Google Drive" with Drive's logo in Drive, "Google Calendar" in Calendar.
 */
export const ProviderPresentationSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(60).optional(),
    icon: AppPathSchema.optional(),
  })
  .refine((presentation) => presentation.name !== undefined || presentation.icon !== undefined, {
    message: 'Expected a name, an icon or both',
  });

export type ProviderPresentation = z.infer<typeof ProviderPresentationSchema>;

/** What an app declares about itself in code; the platform completes it into its `AppManifest`. */
export const AppManifestDeclarationSchema = z.object({
  id: AppIdSchema,
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(280).optional(),
  /**
   * The most the app may ever ask an account for: core permissions and type permissions, maybe
   * on every type (`*:read`, expanded by the core over the types enrolled).
   */
  permissions: z.array(DeclarablePermissionSchema).min(1),
  /** Every entity type the app uses or provides, as its type packages define them. */
  types: z.array(EntityTypeDefinitionSchema).max(50),
  /**
   * Whether the app shows in the first grid of the app switcher (true when left out). An app
   * people seldom open themselves (an editor other apps send people to, a bridge to an outside
   * service) says `false`: it waits under the switcher's "Show more".
   */
  listed: z.boolean().optional(),
  /** By type: the kinds the app supports, their icons and templates (see `SupportedKindSchema`). */
  kinds: z.record(EntityTypeIdSchema, z.array(SupportedKindSchema).min(1).max(50)).optional(),
  /**
   * By type, then by action: the kinds the app handles the action for, among those it supports
   * (their icons show next to the action).
   */
  handles: z
    .record(
      EntityTypeIdSchema,
      z.record(z.string().min(1).max(40), z.array(z.string().min(1).max(40)).min(1).max(50)),
    )
    .optional(),
  /**
   * The app offers itself as the platform's assistant: the page of its own (`embed`, a path from
   * its root) every app's assistant dock frames (see `assistant.ts`).
   */
  assistant: AppAssistantSchema.optional(),
  /**
   * By type it provides: the name and icon it shows as that type's provider (see
   * `ProviderPresentationSchema`). The app's own (`name`, its icon) where left out: in the app
   * switcher and Admin, the app's always are.
   */
  providers: z.record(EntityTypeIdSchema, ProviderPresentationSchema).optional(),
});

export type AppManifestDeclaration = z.infer<typeof AppManifestDeclarationSchema>;

/** What an app provides of one type: the operations it implements (`list` and `read` at least). */
export const ProvidedTypeSchema = z.strictObject({
  operations: z.array(z.string().min(1).max(40)).min(REQUIRED_OPERATIONS.length).max(40),
});

export type ProvidedType = z.infer<typeof ProvidedTypeSchema>;

/** Everything a core needs to enroll an app: an administrator pastes it into the core. */
export const AppManifestSchema = z
  .strictObject({
    ...AppManifestDeclarationSchema.shape,
    /** The app's URL: its origin, and the base path it lives under, if any (see `normalizeAppUrl`). */
    url: WebUrlSchema,
    /** By type: what the app provides to the platform (see `docs/architecture/entities/`). */
    provides: z.record(EntityTypeIdSchema, ProvidedTypeSchema),
    /** The keys the app signs its client authentication with (`private_key_jwt`). */
    jwks: z.strictObject({ keys: z.array(AppPublicKeySchema).min(1).max(4) }),
  })
  .superRefine((manifest, context) => {
    for (const problem of manifestProblems(manifest)) {
      context.addIssue({ code: 'custom', message: problem });
    }
  });

/** What makes a manifest's types, permissions and provided types inconsistent (none: valid). */
export function manifestProblems(manifest: {
  permissions: readonly string[];
  types: readonly z.infer<typeof EntityTypeDefinitionSchema>[];
  provides: Record<string, ProvidedType>;
  kinds?: Record<string, readonly SupportedKind[]>;
  handles?: Record<string, Record<string, readonly string[]>>;
  providers?: Record<string, ProviderPresentation>;
}): string[] {
  const problems: string[] = [];
  const types = new Map(manifest.types.map((type) => [type.id, type]));
  if (types.size !== manifest.types.length) problems.push('A type is declared twice.');
  for (const type of manifest.types) {
    if (type.parent && !types.has(type.parent)) {
      problems.push(`\`${type.id}\` lives in \`${type.parent}\`, which is not declared.`);
    }
  }
  for (const permission of manifest.permissions) {
    if (!isTypePermission(permission)) continue;
    const { type, permission: name } = parseTypePermission(permission);
    const declared = types.get(type);
    if (!declared || !Object.hasOwn(declared.permissions, name)) {
      problems.push(`\`${permission}\` is not a permission of a declared type.`);
    }
  }
  for (const [typeId, supported] of Object.entries(manifest.kinds ?? {})) {
    const type = types.get(typeId);
    if (!type) {
      problems.push(`\`${typeId}\` has kinds but is not declared.`);
      continue;
    }
    const names = supported.map(({ kind }) => kind);
    if (new Set(names).size !== names.length) {
      problems.push(`A kind of \`${typeId}\` is supported twice.`);
    }
    for (const kind of names) {
      if (!type.kinds.includes(kind)) problems.push(`\`${kind}\` is not a kind of \`${typeId}\`.`);
    }
  }
  for (const [typeId, actions] of Object.entries(manifest.handles ?? {})) {
    const type = types.get(typeId);
    if (!type) {
      problems.push(`\`${typeId}\` is handled but not declared.`);
      continue;
    }
    const supported = new Set((manifest.kinds?.[typeId] ?? []).map(({ kind }) => kind));
    for (const [action, handlers] of Object.entries(actions)) {
      const permission = type.actions[action]?.permission;
      if (permission === undefined) {
        problems.push(`\`${action}\` is not an action of \`${typeId}\`.`);
        continue;
      }
      if (!isCoveredBy(typePermission(typeId, permission), manifest.permissions)) {
        problems.push(`Handling \`${action}\` on \`${typeId}\` needs \`${typeId}:${permission}\`.`);
      }
      for (const kind of handlers) {
        if (!supported.has(kind)) {
          problems.push(
            `Handling \`${action}\` for \`${kind}\` needs supporting that kind (\`kinds\`).`,
          );
        }
      }
    }
  }
  for (const [typeId, provided] of Object.entries(manifest.provides)) {
    const type = types.get(typeId);
    if (!type) {
      problems.push(`\`${typeId}\` is provided but not declared.`);
      continue;
    }
    for (const operation of REQUIRED_OPERATIONS) {
      if (!provided.operations.includes(operation)) {
        problems.push(`Providing \`${typeId}\` is serving \`${operation}\`.`);
      }
    }
    for (const operation of provided.operations) {
      if (!Object.hasOwn(type.operations, operation)) {
        problems.push(`\`${operation}\` is not an operation of \`${typeId}\`.`);
      }
    }
    if (type.parent && !(type.parent in manifest.provides)) {
      problems.push(`Providing \`${typeId}\` is providing \`${type.parent}\` too.`);
    }
  }
  for (const typeId of Object.keys(manifest.providers ?? {})) {
    if (!(typeId in manifest.provides)) {
      problems.push(`\`${typeId}\` has a provider name or icon but is not provided.`);
    }
  }
  return problems;
}

export type AppManifest = z.infer<typeof AppManifestSchema>;

/**
 * Security events the core pushes to apps (RFC 8417 Security Event Tokens), by event type
 * URI. Each token carries exactly one event, about its `sub`.
 */
export const SECURITY_EVENTS = {
  /** `sub` is the deleted account: the app forgets it. */
  accountDeleted: 'urn:ismou:event:account-deleted',
  /** `sub` is the app: the core revoked it, it is unenrolled. */
  appRevoked: 'urn:ismou:event:app-revoked',
  /**
   * `sub` is an account whose profile or preferences changed (name, avatar, language): the app
   * renews its sessions' grants, whose new ID tokens carry the account as it is now.
   */
  accountUpdated: 'urn:ismou:event:account-updated',
} as const;

export type SecurityEvent = (typeof SECURITY_EVENTS)[keyof typeof SECURITY_EVENTS];

export const SecurityEventSchema = z.enum([
  SECURITY_EVENTS.accountDeleted,
  SECURITY_EVENTS.appRevoked,
  SECURITY_EVENTS.accountUpdated,
]);

/** The JWT `typ` of Security Event Tokens (RFC 8417). */
export const SECURITY_EVENT_TOKEN_TYPE = 'secevent+jwt';

/** The `Content-Type` of a pushed Security Event Token (RFC 8935). */
export const SECURITY_EVENT_CONTENT_TYPE = `application/${SECURITY_EVENT_TOKEN_TYPE}`;

export class InvalidAppUrlError extends Error {
  override readonly name = 'InvalidAppUrlError';
}

/** A base path an app may live under: lowercase segments (`/apps/drive`), no trailing slash. */
const BASE_PATH_PATTERN = /^(\/[a-z0-9][a-z0-9._-]*)*$/;

/**
 * An app is identified by its URL: an origin (scheme + host + port), alone or followed by the
 * base path it lives under (`https://example.com/apps/drive`, when a gateway serves several apps
 * on one host). Never a trailing slash, a query or a fragment.
 * Throws `InvalidAppUrlError` for anything else (credentials, non-http schemes...).
 */
export function normalizeAppUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new InvalidAppUrlError('App URL is not a valid URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new InvalidAppUrlError('App URL must use http or https.');
  }
  if (url.username || url.password) {
    throw new InvalidAppUrlError('App URL must not contain credentials.');
  }
  if (url.search || url.hash) {
    throw new InvalidAppUrlError('App URL must not have a query or a fragment.');
  }
  const basePath = url.pathname.replace(/\/+$/, '');
  if (!BASE_PATH_PATTERN.test(basePath)) {
    throw new InvalidAppUrlError('App URL path must be made of lowercase segments.');
  }
  return `${url.origin}${basePath}`;
}

/** The base path of an app URL: `''` for an app at the root of its origin, else `/apps/drive`. */
export function appBasePath(appUrl: string): string {
  return new URL(appUrl).pathname.replace(/\/+$/, '');
}

export function isLoopbackUrl(url: string): boolean {
  const { hostname } = new URL(url);
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]'
  );
}

/**
 * Whether `url` lies at or under the app URL `appUrl` (same origin, within its base path).
 * `https://x.com/apps/drive` holds `https://x.com/apps/drive/api`, not `https://x.com/apps/drivex`.
 */
export function isWithinAppUrl(url: string, appUrl: string): boolean {
  const target = new URL(url);
  const app = new URL(appUrl);
  if (target.origin !== app.origin) return false;
  const base = appBasePath(appUrl);
  return base === '' || target.pathname === base || target.pathname.startsWith(`${base}/`);
}

/**
 * An address on the app, from a path of its root (under its base path, if any). Throws for a
 * path leading off the app (another origin, `..` out of its base path): whatever an app declares,
 * the core only ever calls the app itself.
 */
export function appEndpoint(appUrl: string, path: string): string {
  const base = new URL(appUrl);
  const url = new URL(`${appBasePath(appUrl)}${path.startsWith('/') ? '' : '/'}${path}`, base);
  if (!path.startsWith('/') || path.startsWith('//') || !isWithinAppUrl(url.href, appUrl)) {
    throw new Error(`"${path}" leads off the app.`);
  }
  return url.toString();
}

/** Redirect URI registered for an enrolled app. Derived from the convention, never declared. */
export function appRedirectUri(appUrl: string): string {
  return appEndpoint(appUrl, APP_PROTOCOL_PATHS.callback);
}

/**
 * The query of a handle page (`APP_PROTOCOL_PATHS.handle`): the entity the action is about, the
 * share it is reached through, and its kind.
 */
export const HANDLE_PARAMS = {
  provider: 'provider',
  owner: 'owner',
  id: 'id',
  /** `<type>:<id>` of the shared entity, when reached through a share. */
  via: 'via',
  kind: 'kind',
} as const;

export interface HandleTarget {
  providerId: string;
  ownerId: string;
  id: string;
  /** `<type>:<id>`, as `formatPointer` writes it, or `null`. */
  via: string | null;
  kind: string;
}

export function formatHandleQuery({ providerId, ownerId, id, via, kind }: HandleTarget): string {
  const query = new URLSearchParams({
    [HANDLE_PARAMS.provider]: providerId,
    [HANDLE_PARAMS.owner]: ownerId,
    [HANDLE_PARAMS.id]: id,
    [HANDLE_PARAMS.kind]: kind,
  });
  if (via) query.set(HANDLE_PARAMS.via, via);
  return query.toString();
}

/** Reads a handle page's query back; `undefined` when it names no entity. */
export function parseHandleQuery(query: URLSearchParams): HandleTarget | undefined {
  const providerId = query.get(HANDLE_PARAMS.provider);
  const ownerId = query.get(HANDLE_PARAMS.owner);
  const id = query.get(HANDLE_PARAMS.id);
  const kind = query.get(HANDLE_PARAMS.kind);
  if (!providerId || !ownerId || !id || !kind) return undefined;
  return { providerId, ownerId, id, kind, via: query.get(HANDLE_PARAMS.via) };
}
