import {
  type AppManifest,
  AppManifestDeclarationSchema,
  AppManifestSchema,
  normalizeAppUrl,
  type SettingsScope,
} from '@ismou-workspace/contracts';
import { createRoutedFetch, createSilentLogger, type Logger } from '@ismou-workspace/server-kit';
import { Hono } from 'hono';
import {
  type AccountData,
  accountDataKinds,
  createAccountDataRoutes,
} from './account-data/account-data.routes.ts';
import {
  type AccountDeletionHandler,
  createAccountDeletionService,
} from './account-deletion/account-deletion.service.ts';
import { createCoreActivityClient } from './activity/core-activity.client.ts';
import { createCoreChangesClient } from './changes/core-changes.client.ts';
import { createCoreApiClient } from './core-api/core-api.client.ts';
import { createEnrollmentService } from './enrollment/enrollment.service.ts';
import { createEntityGrantService } from './entity-grants/entity-grant.service.ts';
import { createSecurityEventRoutes } from './events/security-event.routes.ts';
import { createHandlerRoutes, type Handlers } from './handlers/handler.routes.ts';
import { createAppIconRoutes } from './icon/app-icon.routes.ts';
import { createAppKeyRepository } from './keys/app-key.repository.ts';
import { createManifestRoutes } from './manifest/manifest.routes.ts';
import { createCoreNotificationsClient } from './notifications/core-notifications.client.ts';
import { createOidcClient } from './oidc/oidc.client.ts';
import type { PlatformConfig } from './platform.config.ts';
import type { PlatformDatabase } from './platform.tables.ts';
import {
  createProviderRoutes,
  type Providers,
  providedTypes,
} from './providers/provider.routes.ts';
import { createCoreRelayRoutes } from './relay/core-relay.routes.ts';
import { createAppCookies } from './session/app.cookies.ts';
import { createAppSessionRepository } from './session/app-session.repository.ts';
import { createAppSignInAttemptRepository } from './session/app-sign-in-attempt.repository.ts';
import { createRequirePermissions } from './session/require-permissions.middleware.ts';
import { createSessionRoutes } from './session/session.routes.ts';
import { createSessionService } from './session/session.service.ts';
import { createSettingsRoutes } from './settings/settings.routes.ts';
import type { SettingsDefinition } from './settings/settings-definition.ts';
import { createSettingsHandler } from './settings/settings-handler.ts';
import { createCoreStorageClient } from './storage/core-storage.client.ts';

export interface PlatformOptions {
  /** The app database; its schema must include `platformTables`. */
  database: PlatformDatabase;
  config: PlatformConfig;
  /** Where platform failures are logged (e.g. an activity report the core refused). */
  logger?: Logger;
  /**
   * Drops what a deleted account owned in the app, once the core announced its deletion. The
   * platform already signed it out.
   */
  onAccountDeleted?: AccountDeletionHandler;
  /**
   * What the app provides, by entity type (declared in its manifest's `types`): its manifest's
   * `provides` follow from it.
   */
  providers?: Providers;
  /**
   * The `server` actions the app runs for other apps (a preview), by entity type then by action:
   * exactly those its manifest's `handles` declares on `server` actions.
   */
  handlers?: Handlers;
  /** Exactly the scopes of the manifest's `settings`: it refuses to start otherwise. */
  settings?: Partial<Record<SettingsScope, SettingsDefinition>>;
  /** What is given is declared in the manifest's `accountData`. */
  accountData?: AccountData;
}

/** Throws when the settings given aren't those the manifest declares, each with its main page. */
function checkSettingsScopes(
  declared: readonly SettingsScope[],
  settings: Partial<Record<SettingsScope, SettingsDefinition>>,
) {
  for (const scope of declared) {
    if (!settings[scope]) {
      throw new Error(`Give the "${scope}" settings: the manifest declares them.`);
    }
  }
  for (const [scope, definition] of Object.entries(settings)) {
    if (!declared.includes(scope as SettingsScope)) {
      throw new Error(`Declare the "${scope}" settings in the manifest to give them.`);
    }
    if (!Object.hasOwn(definition.pages, 'main')) {
      throw new Error(`The "${scope}" settings have no "main" page.`);
    }
  }
}

/** URLs normalized and the declaration validated once, so every component compares like with like. */
export function normalizePlatformConfig(config: PlatformConfig): PlatformConfig {
  const coreUrl = normalizeAppUrl(config.coreUrl);
  const { coreInternalUrl } = config;
  return {
    ...config,
    appUrl: normalizeAppUrl(config.appUrl),
    coreUrl,
    manifest: AppManifestDeclarationSchema.parse(config.manifest),
    // Every request to the core goes through `fetch`: reaching it internally is decided here.
    fetch: coreInternalUrl
      ? createRoutedFetch({
          routes: () => [{ publicUrl: coreUrl, internalOrigin: coreInternalUrl }],
          fetch: config.fetch,
        })
      : config.fetch,
  };
}

/**
 * Makes a Hono server an app of the platform: key and manifest, enrollment, sign-in, security
 * events, the relay to the core for its web client, what it provides, a permission guard,
 * storage and activity.
 */
export function createPlatform({
  database,
  config: rawConfig,
  logger = createSilentLogger(),
  onAccountDeleted,
  providers = {},
  handlers = {},
  settings = {},
  accountData = {},
}: PlatformOptions) {
  const config = normalizePlatformConfig(rawConfig);
  const { types } = config.manifest;
  const provides = providedTypes(types, providers);
  checkSettingsScopes(config.manifest.settings?.scopes ?? [], settings);
  const appKey = createAppKeyRepository(database).findOrCreate();
  const completeManifest = appKey.then(
    ({ publicJwk }): AppManifest =>
      AppManifestSchema.parse({
        ...config.manifest,
        url: config.appUrl,
        provides,
        accountData: accountDataKinds(accountData),
        jwks: { keys: [publicJwk] },
      }),
  );
  const manifest = () => completeManifest;

  const sessions = createAppSessionRepository(database);
  const signInAttempts = createAppSignInAttemptRepository(database);
  const oidcClient = createOidcClient({ config, appKey });
  const enrollment = createEnrollmentService({
    config,
    oidcClient,
    manifest,
    sessions,
    signInAttempts,
    logger,
  });
  const sessionService = createSessionService({
    config,
    oidcClient,
    enrollment,
    sessions,
    signInAttempts,
  });
  const coreApi = createCoreApiClient({ config, enrollment, sessionService });
  const cookies = createAppCookies({ config });
  const requirePermissions = createRequirePermissions({
    appId: config.manifest.id,
    sessionService,
    sessionCookie: cookies.session,
  });
  const changes = createCoreChangesClient({
    appId: config.manifest.id,
    types,
    providers,
    coreApi,
    logger,
  });
  const accountDeletionService = createAccountDeletionService({
    sessions,
    onAccountDeleted,
    logger,
  });

  const routes = new Hono()
    .route('/', createManifestRoutes({ manifest }))
    .route(
      '/',
      createSecurityEventRoutes({
        appId: config.manifest.id,
        oidcClient,
        enrollment,
        accountDeletionService,
        sessions,
      }),
    )
    .route('/', createAppIconRoutes({ icon: config.icon }))
    .route(
      '/',
      createSessionRoutes({ config, manifest, enrollment, sessionService, oidcClient, cookies }),
    )
    .route(
      '/',
      createCoreRelayRoutes({
        coreApi,
        sessionService,
        sessionCookie: cookies.session,
        sessions,
      }),
    )
    .route('/', createProviderRoutes({ types, providers, oidcClient, changes }))
    .route('/', createHandlerRoutes({ manifest: config.manifest, handlers, oidcClient }))
    .route(
      '/',
      createSettingsRoutes({ handler: createSettingsHandler(settings, { logger }), oidcClient }),
    )
    .route('/', createAccountDataRoutes({ accountData, oidcClient, logger }));

  return {
    /** Mount at `/`: every path comes from `APP_PROTOCOL_PATHS`. */
    routes,
    requirePermissions,
    /** The app's files on the core storage, with its own token. */
    storage: createCoreStorageClient({ coreUrl: config.coreUrl, coreApi }),
    /** The app's events, reported to the core's activity log (fire and forget). */
    activity: createCoreActivityClient({ coreApi, logger }),
    /**
     * What changed in the app outside the provider routes, reported to the core for live updates
     * (fire and forget): an entity (`entity`), a topic of its own data (`topic`).
     */
    changes,
    /** Notifications the core sends for the app. */
    notifications: createCoreNotificationsClient({ coreApi, logger }),
    /** Grants of one entity, for work that outlives the account's session. */
    entityGrants: createEntityGrantService({ oidcClient, sessionService }),
    /**
     * The core's API, called by the app's server: as the app itself, for a session's account
     * (its token renewed once when refused), or with an entity grant.
     */
    core: { asApp: coreApi.asApp, forAccount: coreApi.forAccount, withToken: coreApi.withToken },
  };
}

export type Platform = ReturnType<typeof createPlatform>;
