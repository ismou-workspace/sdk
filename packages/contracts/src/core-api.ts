import { z } from 'zod';
import {
  AppAssistantSchema,
  AppIdSchema,
  AppManifestSchema,
  ProvidedTypeSchema,
  ProviderPresentationSchema,
  SupportedKindSchema,
} from './app-protocol.ts';
import { AccountSchema, AccountWithPermissionsSchema } from './entities/account.entity.ts';
import { ProviderSummarySchema } from './entities.ts';
import { EntityTypeDefinitionSchema, EntityTypeIdSchema } from './entity-types.ts';
import {
  AdminPermissionSchema,
  DeclarablePermissionSchema,
  DelegablePermissionSchema,
} from './permissions.ts';
import { AccountPreferencesSchema } from './preferences.ts';
import { InvitationTokenSchema } from './sign-up.ts';
import { WebUrlSchema } from './web-url.ts';

/* Contract between the core web client and the core API. */

/** Core web page the API redirects to when a browser must sign in (with `RETURN_TO_PARAM`). */
export const CORE_SIGN_IN_PAGE_PATH = '/sign-in';

/** Core web page creating an account: the first one, or with an invitation (`INVITATION_PARAM`). */
export const CORE_REGISTER_PAGE_PATH = '/register';

/** Home of the core's Account interface (the signed-in account managing itself). */
export const CORE_ACCOUNT_PAGE_PATH = '/account';

/** Home of the core's Admin interface (platform administration). */
export const CORE_ADMIN_PAGE_PATH = '/admin';

/** Admin › Applications: where an administrator enrolls an app by pasting its manifest. */
export const CORE_ADMIN_APPS_PAGE_PATH = '/admin/apps';

/**
 * Query parameter of `CORE_ADMIN_APPS_PAGE_PATH` naming an app URL to enroll: the page reads the
 * app's manifest from there and opens its review. An unenrolled app links to it.
 */
export const ENROLL_PARAM = 'enroll';

/** The core's marketplace page (administrators): app repositories and installed apps. */
export const CORE_ADMIN_MARKETPLACE_PAGE_PATH = '/admin/marketplace';

/** Icons of the core's own interfaces (SVG, cacheable, embeddable cross-origin by apps). */
export const CORE_BRAND_ICON_PATHS = {
  account: '/brand/account.svg',
  admin: '/brand/admin.svg',
} as const;

/**
 * The core API paths an app's relay forwards for its web client (`APP_PROTOCOL_PATHS.coreRelay`):
 * entities, entity types, the directory, the launcher. Nothing else reaches the core that way.
 */
export const CORE_RELAYED_PATHS = [
  '/api/entities',
  '/api/entity-types',
  '/api/directory',
  '/api/launcher',
] as const;

/** Route patterns of the core API. Fill `:params` with `fillPath`. */
export const CORE_API_PATHS = {
  /**
   * POST `RegistrationInput` → `CurrentAccountResponse` (and signs in): the first account, any
   * account while sign-up is open, or one with a valid invitation (403 otherwise).
   */
  registrations: '/api/registrations',
  /**
   * GET `RegistrationPolicyQuery` → `RegistrationPolicy`: public, what the sign-up page offers
   * (setting up the first account, open sign-up, or invitations only).
   */
  registrationPolicy: '/api/registrations/policy',
  /** GET → `SignUpSetting` (`admin:accounts:read`); PUT `SignUpSetting` (`admin:accounts:write`). */
  signUpSetting: '/api/settings/sign-up',
  /**
   * GET → `InvitationList` (`admin:accounts:read`); POST `InvitationInput` → `CreatedInvitation`
   * (`admin:accounts:write`): its link, shown this once.
   */
  invitations: '/api/invitations',
  /** DELETE → 204: revokes an invitation not used yet (`admin:accounts:write`). */
  invitation: '/api/invitations/:invitationId',
  /** POST `SignInInput` → `CurrentAccountResponse`. */
  sessions: '/api/sessions',
  /** GET → `CurrentAccountResponse`; DELETE signs out. */
  currentSession: '/api/sessions/current',
  /** The signed-in account managing itself. PATCH `AccountUpdate` → `AccountWithPermissions`; DELETE `AccountDeletion` → 204. */
  currentAccount: '/api/account',
  /** PUT `PasswordChange` → 204 (other browser sessions are signed out). */
  currentAccountPassword: '/api/account/password',
  /** PATCH `AccountPreferencesUpdate` → `AccountPreferences` (the language, in every app). */
  currentAccountPreferences: '/api/account/preferences',
  /** PUT multipart (`file`: an accepted image) → `AccountWithPermissions`: the photo becomes the avatar. */
  currentAccountAvatarPhoto: '/api/account/avatar/photo',
  /** POST `AvatarRegeneration` → `AccountWithPermissions`: the generated face of that seed (any photo is deleted). */
  currentAccountAvatarRegeneration: '/api/account/avatar/regeneration',
  /**
   * GET → `Launcher`: what the account can open (Account, Admin, enrolled apps).
   * Authenticated either by the core browser session cookie (core web client), or by
   * `Authorization: Bearer <access token>` issued by the core to an enrolled app: apps' servers
   * call it for their web clients. No CORS: browsers never call it cross-origin.
   */
  launcher: '/api/launcher',
  /** GET → `AccountList` (`admin:accounts:read`). */
  accounts: '/api/accounts',
  /**
   * GET `DirectoryQuery` → `DirectoryAccountList`: other accounts, to share with them
   * (`directory:read`). Authenticated like `launcher`; apps' servers call it for their web
   * clients and to show who a resource is shared with.
   */
  directory: '/api/directory/accounts',
  /** PUT `PermissionsUpdate` → `AccountWithPermissions` (`admin:accounts:write`). */
  accountPermissions: '/api/accounts/:accountId/permissions',
  /**
   * GET `AvatarImageQuery` → `image/png`: an account's avatar, its photo or its generated face,
   * `size` pixels wide (256 by default). Public, like uploaded avatars: for clients that draw no
   * generated face themselves (the Android apps).
   */
  accountAvatarImage: '/api/accounts/:accountId/avatar.png',
  /**
   * GET → `EnrolledAppList` (`admin:apps:read`); POST `EnrollmentRequest` → `EnrolledApp`:
   * enrolls the app of a pasted manifest (`admin:apps:write`).
   */
  apps: '/api/apps',
  /** DELETE `?deleteFiles=` (`AppRevocationQuery`) → 204: revokes an app (`admin:apps:write`). */
  app: '/api/apps/:appId',
  /**
   * POST → `EnrolledApp`: applies the app's pending update; DELETE → 204: declines it, the app
   * keeps what it had (`admin:apps:write`).
   */
  appPendingUpdate: '/api/apps/:appId/pending-update',
  /**
   * PUT `AppOrder` → 204 (`admin:apps:write`): the order of the apps, everywhere they are listed
   * (the app switcher included).
   */
  appOrder: '/api/apps/order',
  /**
   * GET → `AppOrigins`: the origins of the core and of every enrolled app, for an app as itself
   * (`client_credentials`): the pages that may frame its embeddable pages (`frame-ancestors`).
   */
  appOrigins: '/api/apps/origins',
  /**
   * GET → `EnrolledNativeClientList` (`admin:apps:read`); POST `NativeClientEnrollment` →
   * `EnrolledNativeClient`: enrolls a native client from its pasted manifest (`admin:apps:write`).
   */
  nativeClients: '/api/native-clients',
  /**
   * DELETE → 204: revokes a native client, its consents, grants and tokens (`admin:apps:write`):
   * every device it signed in signs in again, once it is enrolled again.
   */
  nativeClient: '/api/native-clients/:clientId',
  /** POST `EnrollmentRequest` → `EnrollmentReview`: what enrolling it would do (`admin:apps:write`). */
  enrollmentReviews: '/api/enrollment-reviews',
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

/** Where `oidc-provider` sends a browser to sign in or consent; the server decides which. */
export const CORE_INTERACTION_PATHS = {
  /** GET: resolves the interaction, or redirects to the sign-in or the consent page. */
  interaction: '/interaction/:uid',
  /** GET → `ConsentRequest`. */
  consentRequest: '/interaction/:uid/consent',
  /** POST → `ConsentDecisionResult`: allows every permission asked. */
  consent: '/interaction/:uid/consent/allow',
  /** POST → `ConsentDecisionResult`: denies the app (`access_denied`). */
  denial: '/interaction/:uid/consent/deny',
} as const;

/** Core web page where an account allows an app (`:uid`: the interaction). */
export const CORE_CONSENT_PAGE_PATH = '/consent/:uid';

export const PASSWORD_MIN_LENGTH = 10;

/** Trimmed and lower-cased before validation, so the same address always matches. */
const emailAddress = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const RegistrationInputSchema = z.object({
  email: emailAddress,
  name: z.string().trim().min(1).max(120),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(256),
  /** The token of a sign-up invitation (`INVITATION_PARAM`): needed while sign-up is closed. */
  invitation: InvitationTokenSchema.optional(),
});

export type RegistrationInput = z.input<typeof RegistrationInputSchema>;

export const SignInInputSchema = z.object({
  email: emailAddress,
  password: z.string().min(1).max(256),
});

export type SignInInput = z.input<typeof SignInInputSchema>;

/** Self-service profile changes. At least one field. */
export const AccountUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    email: emailAddress.optional(),
  })
  .refine((update) => update.name !== undefined || update.email !== undefined, {
    message: 'Nothing to update.',
  });

export type AccountUpdate = z.input<typeof AccountUpdateSchema>;

export const PasswordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  newPassword: z.string().min(PASSWORD_MIN_LENGTH).max(256),
});

export type PasswordChange = z.input<typeof PasswordChangeSchema>;

/** Deleting one's own account requires the password again. */
export const AccountDeletionSchema = z.object({
  password: z.string().min(1).max(256),
});

export type AccountDeletion = z.input<typeof AccountDeletionSchema>;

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

/** The signed-in account of the core web client and its preferences, `null` when signed out. */
export const CurrentAccountResponseSchema = z.object({
  current: AccountWithPermissionsSchema.nullable(),
  preferences: AccountPreferencesSchema.nullable(),
});

export type CurrentAccountResponse = z.infer<typeof CurrentAccountResponseSchema>;

export const AccountListSchema = z.object({
  accounts: z.array(AccountWithPermissionsSchema),
});

export type AccountList = z.infer<typeof AccountListSchema>;

/** The administration permissions an account holds after the update (all others are always held). */
export const PermissionsUpdateSchema = z.object({
  permissions: z.array(AdminPermissionSchema),
});

export type PermissionsUpdate = z.infer<typeof PermissionsUpdateSchema>;

/** What an app's manifest says it may do, as the core keeps it. */
export const AppCapabilitiesSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  url: z.url(),
  /** As its manifest requests them: `*:<name>` stays as it is (see `expandPermissions`). */
  permissions: z.array(DeclarablePermissionSchema),
  /** The entity types it declares (uses or provides). */
  types: z.array(EntityTypeDefinitionSchema),
  provides: z.record(EntityTypeIdSchema, ProvidedTypeSchema),
  /** By type: the kinds it supports, their icons and templates. */
  kinds: z.record(EntityTypeIdSchema, z.array(SupportedKindSchema)),
  /** By type, then by action: the kinds it handles the action for. */
  handles: z.record(EntityTypeIdSchema, z.record(z.string(), z.array(z.string()))),
  /** Whether it shows in the app switcher. */
  listed: z.boolean(),
  /** It offers itself as the platform's assistant: the page every app's dock frames. */
  assistant: AppAssistantSchema.nullable(),
  /** By type it provides: the name and icon it shows as its provider (`ProviderPresentation`). */
  providers: z.record(EntityTypeIdSchema, ProviderPresentationSchema).default({}),
});

export type AppCapabilities = z.infer<typeof AppCapabilitiesSchema>;

export const EnrolledAppSchema = AppCapabilitiesSchema.extend({
  /** The app's manifest id, also its OAuth `client_id`. */
  id: AppIdSchema,
  /** Absolute URL of its icon (`APP_PROTOCOL_PATHS.icon`). */
  iconUrl: z.url(),
  enrolledAt: z.iso.datetime(),
  /**
   * A manifest the app sent that widens its trust (more permissions, types or provided
   * operations, another URL): it applies once an administrator approves it.
   */
  pendingUpdate: AppCapabilitiesSchema.extend({ receivedAt: z.iso.datetime() }).nullable(),
});

export type EnrolledApp = z.infer<typeof EnrolledAppSchema>;

export const EnrolledAppListSchema = z.object({
  apps: z.array(EnrolledAppSchema),
});

export type EnrolledAppList = z.infer<typeof EnrolledAppListSchema>;

/** Every enrolled app, by id, in its new order. */
export const AppOrderSchema = z.object({
  appIds: z.array(AppIdSchema).max(1000),
});

export type AppOrder = z.infer<typeof AppOrderSchema>;

/** `DELETE CORE_API_PATHS.app` query: whether the app's files on the core storage go with it. */
export const AppRevocationQuerySchema = z.object({
  deleteFiles: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export type AppRevocationQuery = z.input<typeof AppRevocationQuerySchema>;

export const ENROLLMENT_WARNING_CODES = [
  'insecure_transport',
  'replaces_enrolled_app',
  'sensitive_permissions',
  // The app lives on the core's origin (under `/apps/`): its pages can act as whoever is signed
  // in to the core, administrators included.
  'shares_core_origin',
  // It asks for permissions on every entity type (`*:read`): those of every app, enrolled now or
  // later.
  'any_type_permissions',
] as const;

export const EnrollmentWarningCodeSchema = z.enum(ENROLLMENT_WARNING_CODES);
export type EnrollmentWarningCode = z.infer<typeof EnrollmentWarningCodeSchema>;

/**
 * What an administrator enrolls: a pasted manifest, or the URL of an app whose manifest the core
 * reads itself (the app's unenrolled page links to the core with it, `ENROLL_PARAM`; the
 * marketplace does the same once an app it installed runs).
 */
export const EnrollmentRequestSchema = z.union([
  z.object({ manifest: AppManifestSchema }),
  z.object({ url: WebUrlSchema }),
]);

export type EnrollmentRequest = z.infer<typeof EnrollmentRequestSchema>;

/** The pasted manifest, checked against the app's live one, and what enrolling it would do. */
export const EnrollmentReviewSchema = z.object({
  manifest: AppManifestSchema,
  warnings: z.array(EnrollmentWarningCodeSchema),
});

export type EnrollmentReview = z.infer<typeof EnrollmentReviewSchema>;

/**
 * What the consent screen shows: an app asking an account for permissions. A native client
 * (`kind: 'native'`, an app installed on a device) has neither address nor icon.
 */
export const ConsentRequestSchema = z.object({
  app: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('app'),
      id: AppIdSchema,
      name: z.string(),
      description: z.string().nullable(),
      url: z.url(),
      iconUrl: z.url(),
    }),
    z.object({
      kind: z.literal('native'),
      id: AppIdSchema,
      name: z.string(),
      description: z.string().nullable(),
    }),
  ]),
  account: AccountSchema,
  /** Everything the app receives once allowed. */
  permissions: z.array(DelegablePermissionSchema),
  /** Those the account never consented to for this app (all of them, the first time). */
  newPermissions: z.array(DelegablePermissionSchema),
  /** The types the app's type permissions belong to (their labels), as the core merged them. */
  types: z.array(EntityTypeDefinitionSchema),
  /** The types the app provides: their permissions also let it store the account's entities. */
  provides: z.array(EntityTypeIdSchema),
  /**
   * A native client's: the apps whose own API it calls (its manifest's `apps`), and what each
   * receives once allowed, beside the client itself. Allowing allows them too. Empty for an app.
   */
  apps: z.array(
    z.object({
      id: AppIdSchema,
      name: z.string(),
      description: z.string().nullable(),
      iconUrl: z.url(),
      permissions: z.array(DelegablePermissionSchema),
      /** Those the account never consented to for this app. */
      newPermissions: z.array(DelegablePermissionSchema),
    }),
  ),
});

export type ConsentRequest = z.infer<typeof ConsentRequestSchema>;

/** Where the browser goes on, once the account allowed or denied. */
export const ConsentDecisionResultSchema = z.object({
  redirectTo: z.url(),
});

export type ConsentDecisionResult = z.infer<typeof ConsentDecisionResultSchema>;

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
