import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
import { AccountSchema } from './entities/account.entity.ts';
import { ProviderSummarySchema } from './entities.ts';
import { EntityTypeIdSchema } from './entity-types.ts';

/* What the apps (and native clients) call on the core: its API for them. */

/** Admin › Applications: where an administrator enrolls an app by pasting its manifest. */
export const CORE_ADMIN_APPS_PAGE_PATH = '/admin/apps';

/**
 * Query parameter of `CORE_ADMIN_APPS_PAGE_PATH` naming an app URL to enroll: the page reads the
 * app's manifest from there and opens its review. An unenrolled app links to it.
 */
export const ENROLL_PARAM = 'enroll';

/**
 * The core API paths an app's relay forwards for its web client (`APP_PROTOCOL_PATHS.coreRelay`):
 * entities, entity types, the directory, the launcher, and the stream of live updates
 * (`CORE_CHANGE_PATHS.stream`). Nothing else reaches the core that way.
 */
export const CORE_RELAYED_PATHS = [
  '/api/changes',
  '/api/entities',
  '/api/entity-types',
  '/api/directory',
  '/api/launcher',
] as const;

/**
 * Route patterns of the core API the apps (and native clients) call. Fill `:params` with
 * `fillPath`. The core's own pages call others, its own.
 */
export const CORE_API_PATHS = {
  /**
   * GET → `Launcher`: what the account can open (Account, Admin, enrolled apps).
   * Authenticated either by the core browser session cookie (core web client), or by
   * `Authorization: Bearer <access token>` issued by the core to an enrolled app: apps' servers
   * call it for their web clients. No CORS: browsers never call it cross-origin.
   */
  launcher: '/api/launcher',
  /**
   * GET `DirectoryQuery` → `DirectoryAccountList`: other accounts, to share with them
   * (`directory:read`). Authenticated like `launcher`; apps' servers call it for their web
   * clients and to show who a resource is shared with.
   */
  directory: '/api/directory/accounts',
  /**
   * GET `AvatarImageQuery` → `image/png`: an account's avatar, its photo or its generated face,
   * `size` pixels wide (256 by default). Public, like uploaded avatars: for clients that draw no
   * generated face themselves (the Android apps).
   */
  accountAvatarImage: '/api/accounts/:accountId/avatar.png',
  /**
   * GET → `AppOrigins`: the origins of the core and of every enrolled app, for an app as itself
   * (`client_credentials`): the pages that may frame its embeddable pages (`frame-ancestors`).
   */
  appOrigins: '/api/apps/origins',
  /**
   * PUT `AppManifest` → 204: an enrolled app sends its manifest at each start, with its
   * `client_credentials` token (see "Updates" in docs/architecture/enrollment.md).
   */
  appManifest: '/api/app-manifest',
  /** GET → `EntityTypeList`: every entity type the enrolled apps declare, merged by version. */
  entityTypes: '/api/entity-types',
  /**
   * GET → `EntityProviderList`: by type the caller may list, every enrolled app providing it, in
   * the apps' order, without asking them anything. Type ids hold a dot: `providers` is none.
   */
  entityProviders: '/api/entity-types/providers',
  /** GET → `EntityHandlerList`: the apps handling actions on entities of the type, and how. */
  entityHandlers: '/api/entity-types/:type/handlers',
  /** GET → `EntityKindList`: the kinds the enrolled apps support for the type, and their icons. */
  entityKinds: '/api/entity-types/:type/kinds',
  /**
   * GET → the blank template of a kind an app supports (its bytes and type, as the app serves
   * them): what a new entity of that kind starts from.
   */
  entityKindTemplate: '/api/entity-types/:type/kinds/:appId/:kind/template',
  /**
   * POST `?kind=` (and `?app=` to pick the handling app) → the answer of a `server` action
   * (`preview`), run by a handling app on the entity. Called by a consumer for the account, or
   * by the entity's provider as itself (its own token), for the owner.
   */
  entityAction: '/api/entities/:type/:providerId/:ownerId/:entityId/actions/:action',
  /**
   * GET → `EntityList`: every entity of the type the account reaches, from every provider; the
   * filter (`only`, `except`) chooses providers, other parameters go on to them.
   */
  entities: '/api/entities/:type',
  /**
   * POST (the provider's body, passed through) → `EntityResult`: creates at that provider, in
   * `?parent=<ownerId>:<id>` if any. Needs the type's `create` permission.
   */
  providerEntities: '/api/entities/:type/:providerId',
  /**
   * GET → `EntityResult`; PATCH (body passed through; `?parent=<id>` moves it) → `EntityResult`;
   * DELETE → 204. Each takes `?via=<type>:<id>` when acting through a share.
   */
  entity: '/api/entities/:type/:providerId/:ownerId/:entityId',
  /** Any method: one of the type's own operations; the provider's answer passes through. */
  entityOperation: '/api/entities/:type/:providerId/:ownerId/:entityId/operations/:operation',
  /** GET → `EntitySharing` (needs `read`). */
  entityShares: '/api/entities/:type/:providerId/:ownerId/:entityId/shares',
  /** PUT `ShareInput` → `EntitySharing`; DELETE → 204 (needs `share`, or one's own share). */
  entityShare: '/api/entities/:type/:providerId/:ownerId/:entityId/shares/:accountId',
} as const;

/** Where an entry of the app switcher leads. `account` and `admin` are the core's own interfaces. */
export const LAUNCHER_ENTRY_KINDS = ['account', 'admin', 'app'] as const;

export const LauncherEntrySchema = z.object({
  id: z.string(),
  kind: z.enum(LAUNCHER_ENTRY_KINDS),
  name: z.string(),
  url: z.url(),
  /** Absolute URL of the entry's icon (an app serves it at `APP_PROTOCOL_PATHS.icon`). */
  iconUrl: z.url(),
  /**
   * Under the switcher's "Show more", out of the first grid: the apps people seldom open
   * themselves (`listed: false`), and Admin.
   */
  more: z.boolean().optional(),
});

export type LauncherEntry = z.infer<typeof LauncherEntrySchema>;

/**
 * The platform's assistant, which every app's dock frames: the first app, in the apps' order,
 * declaring `assistant` in its manifest in force.
 */
export const LauncherAssistantSchema = z.object({
  appId: AppIdSchema,
  name: z.string(),
  /** Absolute URL of its icon (`APP_PROTOCOL_PATHS.icon`). */
  iconUrl: z.url(),
  /** Absolute URL of its embeddable page (its manifest's `assistant.embed`). */
  embedUrl: z.url(),
});

export type LauncherAssistant = z.infer<typeof LauncherAssistantSchema>;

export const LauncherSchema = z.object({
  entries: z.array(LauncherEntrySchema),
  /** `null` without an assistant: no dock is shown. A core that predates it says nothing. */
  assistant: LauncherAssistantSchema.nullable().default(null),
});

export type Launcher = z.infer<typeof LauncherSchema>;

/** Most accounts one directory search returns: a search narrows, it never lists everyone. */
export const DIRECTORY_SEARCH_LIMIT = 10;

/** Most accounts one directory lookup by ids resolves. */
export const DIRECTORY_MAX_IDS = 100;

const DIRECTORY_ID_SEPARATOR = ',';

/** `?search=`: accounts whose name or email contains the text, case-insensitively. */
export const DirectorySearchSchema = z.object({
  search: z.string().trim().min(1).max(100),
});

export type DirectorySearch = z.infer<typeof DirectorySearchSchema>;

/** `?ids=<id>,<id>`: the accounts that still exist among these ids. */
export const DirectoryLookupSchema = z.object({
  ids: z
    .string()
    .transform((ids) => [...new Set(ids.split(DIRECTORY_ID_SEPARATOR).filter(Boolean))])
    .pipe(z.array(z.uuidv4()).min(1).max(DIRECTORY_MAX_IDS)),
});

/** Either a search or a lookup. */
export const DirectoryQuerySchema = z.union([DirectorySearchSchema, DirectoryLookupSchema]);

export type DirectoryQuery = z.output<typeof DirectoryQuerySchema>;

/** The query string of a directory lookup, as `DirectoryQuerySchema` parses it. */
export function formatDirectoryQuery(query: DirectoryQuery): string {
  const params: Record<string, string> =
    'search' in query ? { search: query.search } : { ids: query.ids.join(DIRECTORY_ID_SEPARATOR) };
  return new URLSearchParams(params).toString();
}

/** Accounts of the directory: identity only, never permissions. */
export const DirectoryAccountListSchema = z.object({
  accounts: z.array(AccountSchema),
});

export type DirectoryAccountList = z.infer<typeof DirectoryAccountListSchema>;

/** An app handling an action on one kind of entity of a type, as other apps offer it. */
export const EntityHandlerSchema = z.object({
  appId: AppIdSchema,
  appName: z.string(),
  action: z.string(),
  kind: z.string(),
  /** Absolute URL of the kind's icon, served by the handling app. */
  iconUrl: z.url(),
  /** Absolute URL of the handle page (`APP_PROTOCOL_PATHS.handle`), its query to add. */
  url: z.url(),
});

export type EntityHandler = z.infer<typeof EntityHandlerSchema>;

export const EntityHandlerListSchema = z.object({
  handlers: z.array(EntityHandlerSchema),
});

export type EntityHandlerList = z.infer<typeof EntityHandlerListSchema>;

/** A kind of entity an app supports, as other apps show it (an icon) and create it (a template). */
export const EntityKindSchema = z.object({
  appId: AppIdSchema,
  appName: z.string(),
  kind: z.string(),
  /** Absolute URL of the kind's icon, served by the app. */
  iconUrl: z.url(),
  /** Whether new entities of the kind can start from the app's template (`entityKindTemplate`). */
  hasTemplate: z.boolean(),
});

export type EntityKind = z.infer<typeof EntityKindSchema>;

export const EntityKindListSchema = z.object({
  kinds: z.array(EntityKindSchema),
});

export type EntityKindList = z.infer<typeof EntityKindListSchema>;

/** The origins of the core and of every enrolled app: who may frame an app's embeddable pages. */
export const AppOriginsSchema = z.object({
  origins: z.array(z.string()),
});

export type AppOrigins = z.infer<typeof AppOriginsSchema>;

/**
 * An app providing a type, as consumers offer it: no call made to it, so no `available` nor
 * `active`.
 */
export const EntityTypeProviderSchema = ProviderSummarySchema.omit({
  available: true,
  active: true,
});

export type EntityTypeProvider = z.infer<typeof EntityTypeProviderSchema>;

/**
 * Who provides which type: one entry per type and providing app, for the types the caller may
 * list. A consumer offers a type when one of its providers is `consented`.
 */
export const EntityProviderListSchema = z.object({
  providers: z.array(z.object({ type: EntityTypeIdSchema, provider: EntityTypeProviderSchema })),
});

export type EntityProviderList = z.infer<typeof EntityProviderListSchema>;
