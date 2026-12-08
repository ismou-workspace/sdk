import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
import { Sha256Schema, VersionSchema } from './marketplace.ts';
import { WebUrlSchema } from './web-url.ts';

/*
 * Updates of the core (docs/architecture/core-updates.md): the core's image starts a launcher,
 * which runs the core's latest version, the image's own or one downloaded into the volume. An
 * administrator updates the core from Admin › Apps: it downloads the release, the launcher
 * restarts it on the new version, and goes back to the previous one if that doesn't start.
 */

/** The file the core's release repository describes its latest release in. */
export const CORE_RELEASE_FILE = 'ismou-core.json';

/** Where every core reads its releases: the core's GitHub repository (`repositoryFilesUrl`). */
export const CORE_RELEASES_REPOSITORY = 'https://github.com/ismou-workspace/core';

/**
 * What the core's image gives the versions of the core it runs, which their bundles count on:
 * Node 26, the native modules (`better-sqlite3`, `@node-rs/argon2`, `sharp`) and the launcher.
 * A release built for another runtime needs a new image: the core can't update itself to it.
 */
export const CORE_RUNTIME = 1;

/** The latest release of the core (`CORE_RELEASE_FILE`). */
export const CoreReleaseSchema = z.strictObject({
  version: VersionSchema,
  /** The runtime the bundle was built for (`CORE_RUNTIME`). */
  runtime: z.number().int().positive(),
  /** What the release changes, for administrators. */
  notes: WebUrlSchema.optional(),
  /** A `.tar.gz` of the core's built files: `dist/server.mjs`, `drizzle/`, `web/`. */
  bundle: z.strictObject({
    url: WebUrlSchema,
    /** The bundle is refused unless it has this hash. */
    sha256: Sha256Schema,
  }),
});

export type CoreRelease = z.infer<typeof CoreReleaseSchema>;

/**
 * Where an update of the core stands: none under way (`idle`), the release being downloaded,
 * unpacked (`installing`), or the core restarting on it.
 */
export const CORE_UPDATE_STATES = ['idle', 'downloading', 'installing', 'restarting'] as const;
export const CoreUpdateStateSchema = z.enum(CORE_UPDATE_STATES);
export type CoreUpdateState = z.infer<typeof CoreUpdateStateSchema>;

/** The core's version, the release it may update to, and the update under way. */
export const CoreStatusSchema = z.object({
  /** The version running. */
  version: z.string(),
  /**
   * Whether this core updates itself: it runs under the image's launcher. Otherwise (`pnpm
   * start`, another host) it is updated as it was installed.
   */
  updatable: z.boolean(),
  release: z.discriminatedUnion('status', [
    z.object({ status: z.literal('up-to-date') }),
    z.object({
      status: z.literal('available'),
      version: z.string(),
      notes: z.string().nullable(),
      /** Installed apps that won't run on that version (another breaking line), until updated. */
      incompatibleApps: z.array(z.object({ appId: AppIdSchema, name: z.string() })),
    }),
    /** It can't be read, or needs a new image (another runtime): why. */
    z.object({ status: z.literal('unavailable'), reason: z.string() }),
  ]),
  update: z.object({
    state: CoreUpdateStateSchema,
    /** The version being installed. */
    version: z.string().nullable(),
    /** Why the last attempt failed before restarting (a download, an unpacking). */
    error: z.string().nullable(),
  }),
  /** How the last restart on a new version went, as the launcher recorded it. */
  lastUpdate: z
    .object({
      from: z.string(),
      to: z.string(),
      /** `rolled-back`: the new version didn't start; the previous one runs again. */
      outcome: z.enum(['updated', 'rolled-back']),
      error: z.string().nullable(),
      at: z.iso.datetime(),
    })
    .nullable(),
});

export type CoreStatus = z.infer<typeof CoreStatusSchema>;

/** The core's updates (administrators of apps). */
export const CORE_UPDATE_API_PATHS = {
  /**
   * GET → `CoreStatus` (`admin:apps:read`; `?fresh=true` reads the release repository again);
   * POST → `CoreStatus` (`admin:apps:write`, 202): updates the core to the latest release,
   * refused (409) while apps are being installed or updated.
   */
  update: '/api/core/update',
} as const;

export const CoreStatusQuerySchema = z.object({ fresh: z.stringbool().default(false) });
