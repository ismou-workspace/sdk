import { z } from 'zod';
import { AppIdSchema, CommandShortcutSchema } from './app-protocol.ts';
import { AccountSchema } from './entities/account.entity.ts';
import { ProviderSummarySchema } from './entities.ts';
import { EntityTypeIdSchema } from './entity-types.ts';
import { LauncherTintSchema } from './looks.ts';

/* What the apps (and native clients) call on the core: its API for them. */

/**
 * Query parameter of `CORE_PROTOCOL_PATHS.adminAppsPage` naming an app URL to enroll: the page
 * reads the app's manifest from there and opens its review. An unenrolled app links to it.
 */
export const ENROLL_PARAM = 'enroll';

/**
 * The core API paths an app's relay forwards for its web client (`APP_PROTOCOL_PATHS.coreRelay`):
 * entities, entity types, the directory, the launcher, the stream of live updates
 * (`CORE_CHANGE_PATHS.stream`), the display preferences and the usage summary. Nothing else
 * reaches the core that way.
 */
export const CORE_RELAYED_PATHS = [
  '/api/changes',
  '/api/entities',
  '/api/entity-types',
  '/api/directory',
  '/api/launcher',
  '/api/preferences/display',
  '/api/usage/summary',
] as const;

/**
 * Route patterns of the core API the apps (and native clients) call. Fill `:params` with
 * `fillPath`. The core's own pages call others, its own.
 */
export const CORE_API_PATHS = {
  /**
   * GET → `Launcher`: what the account can open (Artemis, the enrolled apps, Settings).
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
   * GET → `DirectoryAccountList`: whom the account shares with most, then others, before anything
   * is typed (`directory:read`), `DIRECTORY_SUGGESTIONS` at most.
   */
  directorySuggestions: '/api/directory/suggestions',
  /**
   * GET → `GivenShareList`: the account's own entities of the type it shared, from every provider,
   * and with whom. No data: the client reads the entities it shows.
   */
  givenShares: '/api/entity-types/:type/given-shares',
  /** PATCH `DisplayPreferencesPatch` → `AccountPreferences`. With an app's token too. */
  displayPreferences: '/api/preferences/display',
  /** GET → `UsageSummary`. With an app's token too: two numbers, nothing of anyone. */
  usageSummary: '/api/usage/summary',
  /** An app as itself: POST `NotificationInput` → 202; DELETE `?account=&tag=` → 204. */
  notifications: '/api/notifications',
  /**
   * GET `AvatarImageQuery` → `image/png`: an account's avatar, its photo or its generated face,
   * `size` pixels wide (256 by default). Public, like uploaded avatars: for clients that draw no
   * generated face themselves (the Android apps).
   */
  accountAvatarImage: '/api/accounts/:accountId/avatar.png',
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

/** `settings` is the core's Settings; Artemis is an `app`, whose id is `ARTEMIS_APP_ID`. */
export const LAUNCHER_ENTRY_KINDS = ['app', 'settings'] as const;
export const ARTEMIS_APP_ID = 'artemis';

export const LauncherEntrySchema = z.object({
  id: z.string(),
  kind: z.enum(LAUNCHER_ENTRY_KINDS),
  name: z.string(),
  url: z.url(),
  /** Absolute URL of the entry's icon (an app serves it at `APP_PROTOCOL_PATHS.icon`). */
  iconUrl: z.url(),
  /** `null`: no light of its own (Settings). */
  tint: LauncherTintSchema.nullable(),
  /** Under "Show more": an app people seldom open themselves (`listed: false`). */
  more: z.boolean().optional(),
  /** The letter after `G` that goes there. */
  goKey: CommandShortcutSchema.optional(),
  /** It has settings for an account: "Mail settings" in its account menu. */
  hasSettings: z.boolean(),
});

export type LauncherEntry = z.infer<typeof LauncherEntrySchema>;

export const LauncherSchema = z.object({
  /** In order: Artemis, the listed apps, the others, Settings last. Sources aren't here. */
  entries: z.array(LauncherEntrySchema),
  /** Absolute URL of the core's bar page: always there, search works without Artemis. */
  bar: z.object({ url: z.url() }),
  /** The account holds a permission of administration: "Admin" shows in the account menu. */
  administers: z.boolean(),
  /** The platform's version, as the launcher's footer says it: "1.0". Left out: no footer line. */
  version: z.string().optional(),
  /** The schemes some app opens, through `CORE_PROTOCOL_PATHS.open`: `mailto`. */
  opens: z.array(z.string()),
});

export type Launcher = z.infer<typeof LauncherSchema>;

/** GET `CORE_API_PATHS.usageSummary`: the gauge of the account menu. */
export const UsageSummarySchema = z.object({
  usedBytes: z.int().nonnegative(),
  /** The size of the disk; `null` when the server can't tell. */
  totalBytes: z.int().positive().nullable(),
});
export type UsageSummary = z.infer<typeof UsageSummarySchema>;

/** Most people `directorySuggestions` answers. */
export const DIRECTORY_SUGGESTIONS = 5;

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

/**
 * An app providing a type, as consumers offer it: no call made to it, so no `available` nor
 * `active`.
 */
export const EntityTypeProviderSchema = ProviderSummarySchema.omit({
  available: true,
  active: true,
  writable: true,
  places: true,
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
