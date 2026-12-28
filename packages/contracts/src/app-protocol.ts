import { z } from 'zod';
import { ACCOUNT_DATA_KINDS, AccountDataKindSchema } from './account-data.ts';
import { CommandSuitSchema } from './command-suits.ts';
import { modelToolName } from './entity-tools.ts';
import {
  EntityTypeDefinitionSchema,
  EntityTypeIdSchema,
  REQUIRED_OPERATIONS,
} from './entity-types.ts';
import { IconNameSchema, TintSchema } from './looks.ts';
import {
  DeclarablePermissionSchema,
  isCoveredBy,
  isTypePermission,
  parseTypePermission,
  typePermission,
} from './permissions.ts';
import { LOCALES } from './preferences.ts';
import { SettingsScopeSchema } from './settings-scopes.ts';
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
  /** POST `ToolCall` → `ToolResult`: a tool of the type. Called by the core, a provider token. */
  providedTool: '/api/platform/entities/:type/tools/:tool',
  /** The app's settings (`docs/architecture/settings.md`). Called by the core, a settings token. */
  settingsOverview: '/api/platform/settings/:scope',
  settingsPage: '/api/platform/settings/:scope/pages/:page',
  settingsList: '/api/platform/settings/:scope/pages/:page/lists/:list',
  settingsListOrder: '/api/platform/settings/:scope/pages/:page/lists/:list/order',
  settingsOptions: '/api/platform/settings/:scope/pages/:page/options/:field',
  settingsAction: '/api/platform/settings/:scope/actions/:action',
  /** What the app keeps for an account (`accountData`). Called by the core, a token of its own. */
  usage: '/api/platform/usage',
  export: '/api/platform/export',
  emptyTrash: '/api/platform/trash/empty',
} as const;

export type AppProtocolPath = (typeof APP_PROTOCOL_PATHS)[keyof typeof APP_PROTOCOL_PATHS];

/** Conventions of the core that apps rely on. Paths are relative to the core URL. */
export const CORE_PROTOCOL_PATHS = {
  /** Settings: the account first. */
  settingsPage: '/settings',
  appsSettingsPage: '/settings/apps',
  sourcesPage: '/settings/sources',
  adminPage: '/settings/admin',
  /** Admin › Apps, where an administrator enrolls an app (`ENROLL_PARAM`). */
  adminAppsPage: '/settings/admin/apps',
  /** The bar, framed by every app's page. */
  barPage: '/bar',
  /** GET `?url=mailto:…`: redirects to the first app opening that scheme (`opens`). */
  open: '/open',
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

/** A page of the app, with its query: `/new?kind=list`. */
export const AppAddressSchema = z
  .string()
  .max(2_000)
  .regex(/^\/(?!\/)[^\s\\#]*$/, 'Expected a path from the app root');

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

/** A letter: `C` runs it in its app. */
export const CommandShortcutSchema = z.string().regex(/^[a-z]$/, 'Expected one lowercase letter');

/** Something the bar offers from anywhere: it opens a page of the app. */
export const ManifestCommandSchema = z.strictObject({
  id: z
    .string()
    .max(40)
    .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/),
  icon: IconNameSchema,
  path: AppAddressSchema,
  shortcut: CommandShortcutSchema.optional(),
  /** The page takes what was typed, in `?text=`. */
  accepts: z.literal('text').optional(),
  /** With `accepts`: offered first when the text looks like this, last otherwise. */
  suits: CommandSuitSchema.optional(),
});
export type ManifestCommand = z.infer<typeof ManifestCommandSchema>;

export const ManifestMessagesSchema = z.object({
  /** By command id. */
  commands: z.record(
    z.string(),
    z.object({
      /** `{text}`: what was typed. Such a command shows only once something is. */
      label: z.string().trim().min(1).max(60),
      keywords: z.array(z.string().trim().min(1).max(30)).max(10),
    }),
  ),
});

export const ManifestSettingsSchema = z.strictObject({
  scopes: z.array(SettingsScopeSchema).min(1).max(2),
  /** Where the account's settings show. `sources`: a bridge to an outside service. */
  place: z.enum(['apps', 'sources']).default('apps'),
});
export type ManifestSettings = z.infer<typeof ManifestSettingsSchema>;

/** Schemes a browser runs or reads by itself: no app opens them. */
export const CLOSED_SCHEMES = [
  'about',
  'blob',
  'data',
  'file',
  'filesystem',
  'http',
  'https',
  'javascript',
  'vbscript',
  'view-source',
] as const;

/** A scheme an app opens: `mailto`, `web+event`. */
export const OpenableSchemeSchema = z
  .string()
  .regex(/^[a-z][a-z0-9+.-]{0,30}$/, 'Expected a scheme, without its colon')
  .refine((scheme) => !(CLOSED_SCHEMES as readonly string[]).includes(scheme), {
    message: 'No app opens this scheme.',
  });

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
   * By type it provides: the name and icon it shows as that type's provider (see
   * `ProviderPresentationSchema`). The app's own (`name`, its icon) where left out: in the app
   * switcher and Admin, the app's always are.
   */
  providers: z.record(EntityTypeIdSchema, ProviderPresentationSchema).optional(),
  /** Its light, on its icon, its settings, its pages. Left out: none. */
  tint: TintSchema.optional(),
  /** The letter after `G` that goes to it. Taken twice, the first app in order has it. */
  goKey: CommandShortcutSchema.optional(),
  settings: ManifestSettingsSchema.optional(),
  commands: z.array(ManifestCommandSchema).max(20).optional(),
  /** The page searching the app: `q` is set in its query ("See all in Mail"). */
  search: AppAddressSchema.optional(),
  /** By scheme, the page opening such an address: `url` is set in its query. */
  opens: z.record(OpenableSchemeSchema, AppAddressSchema).optional(),
  /** The commands' words. English at least, once there are commands. */
  messages: z.partialRecord(z.enum(LOCALES), ManifestMessagesSchema).optional(),
});

export type AppManifestDeclaration = z.infer<typeof AppManifestDeclarationSchema>;

/** What an app provides of one type: the operations it implements (`list` and `read` at least). */
export const ProvidedTypeSchema = z.strictObject({
  operations: z.array(z.string().min(1).max(40)).min(REQUIRED_OPERATIONS.length).max(40),
  /** The type's tools it implements. */
  tools: z.array(z.string().min(1).max(40)).max(20),
});

export type ProvidedType = z.infer<typeof ProvidedTypeSchema>;

/** Everything a core needs to enroll an app: an administrator pastes it into the core. */
export const AppManifestSchema = z
  .strictObject({
    ...AppManifestDeclarationSchema.shape,
    /** The app's own origin (see `normalizeAppUrl`). */
    url: WebUrlSchema.refine((url) => URL.parse(url)?.origin === url, 'Expected an origin'),
    /** By type: what the app provides to the platform (see `docs/architecture/entities/`). */
    provides: z.record(EntityTypeIdSchema, ProvidedTypeSchema),
    /** What it answers of an account's data: from `createPlatform({ accountData })`. */
    accountData: z.array(AccountDataKindSchema).max(ACCOUNT_DATA_KINDS.length),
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
  listed?: boolean;
  settings?: ManifestSettings;
  commands?: readonly ManifestCommand[];
  messages?: Partial<Record<string, z.infer<typeof ManifestMessagesSchema>>>;
}): string[] {
  const problems: string[] = [];
  const { settings, commands = [] } = manifest;
  if (settings && new Set(settings.scopes).size !== settings.scopes.length)
    problems.push('A settings scope is declared twice.');
  if (settings?.place === 'sources' && manifest.listed !== false)
    problems.push('A source is not listed (`listed: false`).');
  if (new Set(commands.map(({ id }) => id)).size !== commands.length)
    problems.push('A command is declared twice.');
  for (const { id, accepts, suits } of commands) {
    if (suits && !accepts) problems.push(`The command \`${id}\` suits a text it doesn't accept.`);
    if (!manifest.messages?.en?.commands[id])
      problems.push(`The en messages lack the command \`${id}\`.`);
  }
  const toolNames = new Map<string, string>();
  for (const type of manifest.types) {
    for (const tool of Object.keys(type.tools)) {
      const name = modelToolName(type.id, tool);
      const other = toolNames.get(name);
      if (other) problems.push(`\`${type.id}\` and \`${other}\` both name a tool \`${name}\`.`);
      toolNames.set(name, type.id);
    }
  }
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
    for (const tool of provided.tools) {
      if (!Object.hasOwn(type.tools, tool))
        problems.push(`\`${tool}\` is not a tool of \`${typeId}\`.`);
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

/**
 * An app is identified by its URL: its own origin (scheme + host + port), never a path of
 * another's: a subdomain of the core's host, `<id>.localhost` in development, or a port of its own
 * at an IP address. Never a trailing slash, a query or a fragment.
 * Throws `InvalidAppUrlError` for anything else (credentials, non-http schemes, a path...).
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
  if (url.pathname !== '/' || url.search || url.hash) {
    throw new InvalidAppUrlError('App URL must be an origin: no path, query or fragment.');
  }
  return url.origin;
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
 * An address on the app, from a path of its root. Throws for a path leading off the app (another
 * origin): whatever an app declares, the core only ever calls the app itself.
 */
export function appEndpoint(appUrl: string, path: string): string {
  const url = new URL(path, appUrl);
  if (!path.startsWith('/') || url.origin !== new URL(appUrl).origin) {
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

/** `appEndpoint`, with a value set in the query: `appEndpointWith(url, '/search', 'q', 'boat')`. */
export function appEndpointWith(appUrl: string, path: string, name: string, value: string): string {
  const url = new URL(appEndpoint(appUrl, path));
  url.searchParams.set(name, value);
  return url.toString();
}

/** A page of the core's Settings, for an app to lead to. `?of=` names what the page is about. */
export function coreSettingsUrl(
  coreUrl: string,
  target: { place: 'apps' | 'sources' | 'admin'; appId: string; page?: string; of?: string },
): string {
  const place = target.place === 'admin' ? 'admin/services' : target.place;
  const page = target.page && target.page !== 'main' ? `/${encodeURIComponent(target.page)}` : '';
  const url = new URL(`/settings/${place}/${encodeURIComponent(target.appId)}${page}`, coreUrl);
  if (target.of) url.searchParams.set('of', target.of);
  return url.toString();
}
