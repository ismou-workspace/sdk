import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
import { WebUrlSchema } from './web-url.ts';

/*
 * The marketplace (docs/architecture/marketplace.md): administrators list the app repositories
 * they trust; each describes its app in `APP_PACKAGE_FILE`, with the bundle to download. The core
 * unpacks it, runs its server as a process of its own, serves it at `/apps/<id>`, and enrolls it.
 */

/** The file an app repository describes its app in, at its root (or the folder it names). */
export const APP_PACKAGE_FILE = 'ismou-app.json';

/**
 * The format of `APP_PACKAGE_FILE` this platform reads. Format 2 names the core version the app
 * was built for (`core`); a package of another format is listed as unavailable, saying why.
 */
export const APP_PACKAGE_FORMAT = 2;

/** A version: `major.minor.patch`, maybe with a prerelease (`-rc.1`) and build metadata (`+abc`). */
const VERSION_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export const VersionSchema = z
  .string()
  .regex(VERSION_PATTERN, 'Expected a version (major.minor.patch)');

/**
 * How an app built for one core version stands with the core running: it runs (`compatible`),
 * it needs a newer core (`core-outdated`: updating the core fixes it), or it was built for an
 * older, incompatible core (`app-outdated`: a new release of the app fixes it).
 */
export const CORE_COMPATIBILITIES = ['compatible', 'core-outdated', 'app-outdated'] as const;
export const CoreCompatibilitySchema = z.enum(CORE_COMPATIBILITIES);
export type CoreCompatibility = z.infer<typeof CoreCompatibilitySchema>;

function versionNumbers(version: string): [number, number, number] | undefined {
  const match = VERSION_PATTERN.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : undefined;
}

/** -1, 0 or 1 as `a` is below, equal to or above `b`, prerelease and build metadata aside. */
function compareNumbers(a: readonly number[], b: readonly number[]): number {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference) return Math.sign(difference);
  }
  return 0;
}

/**
 * The breaking line of a version: its first number that isn't 0 and those before it, as Cargo
 * reads versions. `1.4.2` is on line `1`, `0.11.3` on `0.11`, `0.0.7` on `0.0.7`: within a line,
 * a release adds and fixes (`1.4` → `1.5`, `0.11.0` → `0.11.3`), and a new line breaks.
 */
function breakingLine(numbers: readonly number[]): number[] {
  const first = numbers.findIndex((number) => number !== 0);
  return numbers.slice(0, first === -1 ? numbers.length : first + 1);
}

/**
 * Whether an app built for core `builtFor` runs on core `core`: the same breaking line, and a
 * core at least as recent within it (the app may use what that release added). Patch releases,
 * prereleases and build metadata don't matter beyond that.
 */
export function coreCompatibility(builtFor: string, core: string): CoreCompatibility {
  const [app, running] = [versionNumbers(builtFor), versionNumbers(core)];
  if (!app || !running) return 'app-outdated';
  const sameLine = compareNumbers(breakingLine(app), breakingLine(running)) === 0;
  const newer = compareNumbers(app, running) > 0;
  if (newer) return 'core-outdated';
  return sameLine ? 'compatible' : 'app-outdated';
}

/** Whether version `a` is a later release than `b` (numbers only). */
export function isLaterVersion(a: string, b: string): boolean {
  const [left, right] = [versionNumbers(a), versionNumbers(b)];
  return left !== undefined && right !== undefined && compareNumbers(left, right) > 0;
}

/**
 * What the core gives the apps it runs, which their bundles count on: Node 26, and the native
 * modules `better-sqlite3` and `sharp`, which a bundle leaves out (it can't ship binaries for every
 * system). A package names the runtime it was built for; the core runs only its own.
 */
export const APP_RUNTIME = 1;

/**
 * The server of a bundle, from its root. A bundle is laid out like an app's folder in this
 * repository (`api/dist/server.mjs`, `api/drizzle/`, `web/dist/`...), so the defaults of the
 * app's configuration find everything without being told.
 */
export const APP_BUNDLE_SERVER = 'api/dist/server.mjs';

/** Where the apps the core runs live, on its own host: `<core URL>/apps/<id>`. */
export const INSTALLED_APPS_PATH = '/apps';

/**
 * How the core addresses the apps it runs: under a path of its own origin (`path`, the default:
 * `https://ismou.example.com/apps/drive`), or each on a subdomain of its host (`subdomain`:
 * `https://drive.ismou.example.com`), which needs a wildcard DNS record and certificate.
 */
export const APP_ADDRESSING_MODES = ['path', 'subdomain'] as const;

export const AppAddressingModeSchema = z.enum(APP_ADDRESSING_MODES);

export type AppAddressingMode = z.infer<typeof AppAddressingModeSchema>;

/** The public URL of an app the core runs. */
export function installedAppUrl(
  coreUrl: string,
  appId: string,
  mode: AppAddressingMode = 'path',
): string {
  const core = new URL(coreUrl);
  return mode === 'subdomain'
    ? `${core.protocol}//${appId}.${core.host}`
    : `${core.origin}${INSTALLED_APPS_PATH}/${appId}`;
}

/** Whether apps can live on subdomains of the core's host: not of an IP address. */
export function supportsSubdomainApps(coreUrl: string): boolean {
  const { hostname } = new URL(coreUrl);
  return !/^[\d.]+$/.test(hostname) && !hostname.startsWith('[');
}

/** How the core addresses the apps it runs, with an example of each mode. */
export const AppAddressingSchema = z.object({
  mode: AppAddressingModeSchema,
  /** Where an app (`drive`) would live in each mode. */
  examples: z.object({ path: z.string(), subdomain: z.string().nullable() }),
});

export type AppAddressing = z.infer<typeof AppAddressingSchema>;

/** PUT of `MARKETPLACE_API_PATHS.addressing`. */
export const AppAddressingInputSchema = z.object({ mode: AppAddressingModeSchema });

export type AppAddressingInput = z.infer<typeof AppAddressingInputSchema>;

/** What the core answers at `MARKETPLACE_API_PATHS.addressingProbe`, on any host reaching it. */
export const AddressingProbeSchema = z.object({ probe: z.string() });

export type AddressingProbe = z.infer<typeof AddressingProbeSchema>;

/** A relative path of the repository, from the package file's folder. */
const RepositoryPathSchema = z
  .string()
  .max(300)
  .regex(/^(?!\/)[A-Za-z0-9._/-]+$/, 'Expected a relative path')
  .refine((path) => !path.split('/').includes('..'), 'Expected no `..`');

/** The SHA-256 of a file, in lowercase hexadecimal. */
export const Sha256Schema = z.string().regex(/^[0-9a-f]{64}$/, 'Expected a SHA-256 in hexadecimal');

/**
 * What an app's folder says of it in `APP_PACKAGE_FILE`, before packing (`ismou-pack-app` adds
 * the format, the runtime and the bundle).
 */
export const AppPackageSourceSchema = z.strictObject({
  id: AppIdSchema,
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(280).optional(),
  /** The app's version, compared with what is installed (`1.4.0`). */
  version: VersionSchema,
  /** The app's icon (SVG), a path of the repository. */
  icon: RepositoryPathSchema.refine(
    (path) => path.endsWith('.svg'),
    'Expected an SVG file',
  ).optional(),
  /**
   * The core version the app was built for: a core runs it on the same breaking line, from
   * that version on (`coreCompatibility`).
   */
  core: VersionSchema,
});

export type AppPackageSource = z.infer<typeof AppPackageSourceSchema>;

/**
 * What an app repository says of its app (`APP_PACKAGE_FILE`): how it shows in the marketplace,
 * and the bundle the core runs. Its server is an app of the platform (`@ismou-workspace/app-server`),
 * configured by `PORT`, `PUBLIC_URL`, `CORE_URL` and `CORE_INTERNAL_URL`, which the core sets; it
 * runs in its own data folder.
 */
export const AppPackageSchema = z.strictObject({
  ...AppPackageSourceSchema.shape,
  format: z.literal(APP_PACKAGE_FORMAT),
  /** The runtime the bundle was built for (`APP_RUNTIME`). */
  runtime: z.number().int().positive(),
  /** A `.tar.gz` of the app's built files (`APP_BUNDLE_SERVER` and what it reads). */
  bundle: z.strictObject({
    /** An https URL, or a path of the repository. */
    url: z.union([WebUrlSchema, RepositoryPathSchema]),
    /** The bundle is refused unless it has this hash. */
    sha256: Sha256Schema,
  }),
});

export type AppPackage = z.infer<typeof AppPackageSchema>;
export type AppPackageInput = z.input<typeof AppPackageSchema>;

export class InvalidRepositoryUrlError extends Error {
  override readonly name = 'InvalidRepositoryUrlError';
}

/**
 * Where a repository's files are read: a GitHub repository (`https://github.com/owner/repo`,
 * its default branch) or one of its folders (`…/tree/<ref>/<folder>`) is read from
 * `raw.githubusercontent.com`; any other http(s) URL is the folder holding the files itself.
 */
export function repositoryFilesUrl(repositoryUrl: string): string {
  let url: URL;
  try {
    url = new URL(repositoryUrl.trim());
  } catch {
    throw new InvalidRepositoryUrlError('The repository URL is not a valid URL.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new InvalidRepositoryUrlError('The repository URL must use https.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new InvalidRepositoryUrlError('The repository URL must be a plain address.');
  }
  const segments = url.pathname.split('/').filter(Boolean);
  if (url.hostname === 'github.com') {
    const [owner, repository, tree, ref, ...folder] = segments;
    if (!owner || !repository || (tree !== undefined && (tree !== 'tree' || !ref))) {
      throw new InvalidRepositoryUrlError(
        'Expected https://github.com/<owner>/<repository>[/tree/<branch>/<folder>].',
      );
    }
    const name = repository.replace(/\.git$/, '');
    return `https://raw.githubusercontent.com/${[owner, name, ref ?? 'HEAD', ...folder].join('/')}/`;
  }
  return `${url.origin}/${segments.length ? `${segments.join('/')}/` : ''}`;
}

/** A file of the repository (a path from the package file's folder), or an absolute URL as is. */
export function repositoryFileUrl(repositoryUrl: string, path: string): string {
  return new URL(path, repositoryFilesUrl(repositoryUrl)).href;
}

export const AppRepositoryInputSchema = z.object({ url: WebUrlSchema });
export type AppRepositoryInput = z.input<typeof AppRepositoryInputSchema>;

/** A repository as the marketplace lists it, with what it offers now. */
export const AppRepositorySchema = z.object({
  id: z.string(),
  url: z.string(),
  addedAt: z.iso.datetime(),
  /** One of Ismou's own apps, which every core lists: it can't be removed. */
  builtIn: z.boolean(),
  /** Its app, or why it could not be read (or can't run here). */
  listing: z.discriminatedUnion('status', [
    z.object({
      status: z.literal('available'),
      package: AppPackageSchema,
      /** The icon, read from the repository. */
      iconUrl: z.string().nullable(),
      /** Whether it runs on this core: only a `compatible` package installs. */
      compatibility: CoreCompatibilitySchema,
    }),
    z.object({ status: z.literal('unavailable'), reason: z.string() }),
  ]),
});

export type AppRepository = z.infer<typeof AppRepositorySchema>;

export const AppRepositoryListSchema = z.object({ repositories: z.array(AppRepositorySchema) });
export type AppRepositoryList = z.infer<typeof AppRepositoryListSchema>;

/**
 * Where an installed app stands: its bundle being downloaded (`installing`), its server starting
 * or answering, stopped (being updated, or uninstalled), failed (it can't be downloaded, or its
 * server keeps exiting), or not started because it wasn't built for this core (`incompatible`:
 * its update, or the core's, brings it back).
 */
export const INSTALLATION_STATES = [
  'installing',
  'starting',
  'running',
  'stopped',
  'failed',
  'incompatible',
] as const;
export const InstallationStateSchema = z.enum(INSTALLATION_STATES);
export type InstallationState = z.infer<typeof InstallationStateSchema>;

/** An app the core runs. */
export const InstallationSchema = z.object({
  appId: AppIdSchema,
  repositoryId: z.string().nullable(),
  name: z.string(),
  version: z.string(),
  /**
   * The core version the installed version was built for; `null` for a package of an older
   * format, built before versions were named (`incompatible`).
   */
  core: z.string().nullable(),
  /**
   * The version its repository offers beyond the installed one, and whether it runs on this
   * core (`core-outdated`: once the core is updated); `null` when there is none.
   */
  update: z
    .object({ version: z.string(), core: z.string(), compatibility: CoreCompatibilitySchema })
    .nullable(),
  url: z.string(),
  state: InstallationStateSchema,
  /** Why it failed, when it did. */
  error: z.string().nullable(),
  /** Whether the app is enrolled: the core enrolls it once it runs, unless revoked since. */
  enrolled: z.boolean(),
  installedAt: z.iso.datetime(),
});

export type Installation = z.infer<typeof InstallationSchema>;

export const InstallationListSchema = z.object({ installations: z.array(InstallationSchema) });
export type InstallationList = z.infer<typeof InstallationListSchema>;

export const InstallationRequestSchema = z.object({ repositoryId: z.string().min(1) });
export type InstallationRequest = z.infer<typeof InstallationRequestSchema>;

export const UninstallQuerySchema = z.object({
  /** Also delete the app's data folder and its files on the core: nothing of it stays. */
  deleteData: z.stringbool().default(false),
});

/** The core's marketplace API (administrators). */
export const MARKETPLACE_API_PATHS = {
  /** GET → `AppRepositoryList`; POST `AppRepositoryInput` → `AppRepository`. */
  repositories: '/api/marketplace/repositories',
  /** DELETE → 204. */
  repository: '/api/marketplace/repositories/:repositoryId',
  /** GET → `InstallationList`; POST `InstallationRequest` → `Installation` (202). */
  installations: '/api/marketplace/installations',
  /**
   * PUT → `Installation` (202): runs the repository's current version, or starts the installed
   * one again; DELETE `?deleteData` → 204.
   */
  installation: '/api/marketplace/installations/:appId',
  /** POST → `Installation` (202): starts the installed version's server again, never updating it. */
  installationRestart: '/api/marketplace/installations/:appId/restart',
  /**
   * GET → `AppAddressing` (`admin:apps:read`); PUT `AppAddressingInput` → `AppAddressing`
   * (`admin:apps:write`): the core checks that subdomains of its host reach it, then moves
   * every app it runs to its new address.
   */
  addressing: '/api/marketplace/addressing',
  /**
   * GET → `AddressingProbe`, public: the core's proof that a request for a subdomain of its
   * host reached it (DNS record, certificate and proxy in place).
   */
  addressingProbe: '/api/marketplace/addressing/probe',
} as const;
