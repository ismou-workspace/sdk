import { z } from 'zod';
import { AppIdSchema } from './app-protocol.ts';
import { WebUrlSchema } from './web-url.ts';

/*
 * What an app repository publishes for the marketplace (docs/architecture/marketplace.md): its
 * app, described in `APP_PACKAGE_FILE`, with the bundle a core downloads and runs.
 */

/** The file an app repository describes its app in, at its root (or the folder it names). */
export const APP_PACKAGE_FILE = 'ismou-app.json';

/**
 * The format of `APP_PACKAGE_FILE` this platform reads: a package of another format is listed as
 * unavailable, saying why.
 */
export const APP_PACKAGE_FORMAT = 1;

/** A version: `major.minor.patch`, maybe with a prerelease (`-rc.1`) and build metadata (`+abc`). */
const VERSION_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export const VersionSchema = z
  .string()
  .regex(VERSION_PATTERN, 'Expected a version (major.minor.patch)');

/**
 * How an app speaking one platform version stands with a core speaking another: it runs
 * (`compatible`), it needs a newer core (`core-outdated`: updating the core fixes it), or it
 * speaks an older, incompatible one (`app-outdated`: a new release of the app fixes it).
 */
export const PLATFORM_COMPATIBILITIES = ['compatible', 'core-outdated', 'app-outdated'] as const;
export const PlatformCompatibilitySchema = z.enum(PLATFORM_COMPATIBILITIES);
export type PlatformCompatibility = z.infer<typeof PlatformCompatibilitySchema>;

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
 * Whether an app speaking platform version `app` runs on a core speaking `core` (each the
 * `PLATFORM_VERSION` it was built with): the same breaking line, and a core at least as recent
 * within it (the app may use what that version added). Prereleases and build metadata aside.
 */
export function platformCompatibility(app: string, core: string): PlatformCompatibility {
  const [appNumbers, coreNumbers] = [versionNumbers(app), versionNumbers(core)];
  if (!appNumbers || !coreNumbers) return 'app-outdated';
  if (compareNumbers(appNumbers, coreNumbers) > 0) return 'core-outdated';
  const sameLine = compareNumbers(breakingLine(appNumbers), breakingLine(coreNumbers)) === 0;
  return sameLine ? 'compatible' : 'app-outdated';
}

/** The identifiers of a version's prerelease (`1.0.0-next.2` → `next`, `2`), none for a release. */
function prereleaseOf(version: string): string[] {
  const [rest = ''] = version.split('+');
  const dash = rest.indexOf('-');
  return dash === -1 ? [] : rest.slice(dash + 1).split('.');
}

/**
 * -1, 0 or 1 as SemVer orders two prereleases of the same numbers: a release above any of them,
 * then identifier by identifier (numeric ones as numbers, below the others), then by length.
 */
function comparePrereleases(a: readonly string[], b: readonly string[]): number {
  if (!a.length || !b.length) return Math.sign(b.length - a.length);
  for (let index = 0; index < Math.min(a.length, b.length); index++) {
    const [left = '', right = ''] = [a[index], b[index]];
    if (left === right) continue;
    const [leftNumber, rightNumber] = [/^\d+$/.test(left), /^\d+$/.test(right)];
    if (leftNumber && rightNumber) return Math.sign(Number(left) - Number(right));
    if (leftNumber !== rightNumber) return leftNumber ? -1 : 1;
    return left < right ? -1 : 1;
  }
  return Math.sign(a.length - b.length);
}

/** Whether version `a` is a later release than `b`, in SemVer's order (build metadata aside). */
export function isLaterVersion(a: string, b: string): boolean {
  const [left, right] = [versionNumbers(a), versionNumbers(b)];
  if (!left || !right) return false;
  const order = compareNumbers(left, right) || comparePrereleases(prereleaseOf(a), prereleaseOf(b));
  return order > 0;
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

/** What a bundle holds, of what the app's folder has: its server, migrations, templates, client. */
export const APP_BUNDLE_FOLDERS = ['api/dist', 'api/drizzle', 'api/templates', 'web/dist'] as const;

/** A relative path of the repository, from the package file's folder. */
const RepositoryPathSchema = z
  .string()
  .max(300)
  .regex(/^(?!\/)[A-Za-z0-9._/-]+$/, 'Expected a relative path')
  .refine((path) => !path.split('/').includes('..'), 'Expected no `..`');

/** The SHA-256 of a file, in lowercase hexadecimal. */
export const Sha256Schema = z.string().regex(/^[0-9a-f]{64}$/, 'Expected a SHA-256 in hexadecimal');

/**
 * What an app's folder says of it in `APP_PACKAGE_FILE`, by hand. `ismou-pack-app` adds the
 * rest (`AppPackageSchema`), what nobody writes: the format, the platform version, the runtime
 * and the bundle.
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
});

export type AppPackageSource = z.infer<typeof AppPackageSourceSchema>;

/** What `ismou-pack-app` adds to the source: never written by hand. */
export const PACKED_FIELDS = ['format', 'platform', 'runtime', 'bundle'] as const;

/**
 * What an app repository says of its app (`APP_PACKAGE_FILE`): how it shows in the marketplace,
 * and the bundle the core runs. Its server is an app of the platform (`@ismou-workspace/app-server`),
 * configured by `PORT`, `PUBLIC_URL`, `CORE_URL` and `CORE_INTERNAL_URL`, which the core sets; it
 * runs in its own data folder. Fields a core doesn't know are ignored: a later format may add
 * some without cutting older cores off (it changes `format` only to break).
 */
export const AppPackageSchema = z.object({
  ...AppPackageSourceSchema.shape,
  format: z.literal(APP_PACKAGE_FORMAT),
  /**
   * The platform version the app speaks: the `PLATFORM_VERSION` it was built with. A core runs
   * it when `platformCompatibility` says so.
   */
  platform: VersionSchema,
  /** The runtime the bundle was built for (`APP_RUNTIME`). */
  runtime: z.number().int().positive(),
  /** A `.tar.gz` of the app's built files (`APP_BUNDLE_FOLDERS`). */
  bundle: z.object({
    /** An https URL, or a path of the repository. */
    url: z.union([WebUrlSchema, RepositoryPathSchema]),
    /** The bundle is refused unless it has this hash. */
    sha256: Sha256Schema,
  }),
});

export type AppPackage = z.infer<typeof AppPackageSchema>;
export type AppPackageInput = z.input<typeof AppPackageSchema>;
