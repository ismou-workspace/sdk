#!/usr/bin/env node
/**
 * Packs a built app for the marketplace (docs/architecture/marketplace.md): its bundle, a
 * `.tar.gz` of its built files laid out like its folder, and its package file (`ismou-app.json`)
 * naming it, with its icon. The output folder is a repository: publish it on any web server.
 *
 * The app's folder holds its package file without the bundle (or with the previous one), naming
 * the core version the app was built for (`core`), and is built already (`pnpm build`). With `--bundle-base`, the package names the bundle at that URL
 * (where a release publishes it); without, next to the package file.
 *
 * Usage: ismou-pack-app <app folder> <output folder> [--bundle-base <url>]
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { c as createTar } from 'tar';

/** `APP_RUNTIME` of `@ismou-workspace/contracts`: what the bundles built here count on. */
const RUNTIME = 1;
/** `APP_PACKAGE_FORMAT` of `@ismou-workspace/contracts`: the package file written. */
const FORMAT = 2;
/** `VersionSchema` of `@ismou-workspace/contracts`. */
const VERSION =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
/** `APP_BUNDLE_SERVER` of `@ismou-workspace/contracts`. */
const SERVER = 'api/dist/server.mjs';
/** What a bundle holds, of what the app has: its server, migrations, templates, web client. */
const BUNDLED = ['api/dist', 'api/drizzle', 'api/templates', 'web/dist'];
const PACKAGE_FILE = 'ismou-app.json';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { 'bundle-base': { type: 'string' } },
});
const [appArgument, outArgument] = positionals;
if (!appArgument || !outArgument) {
  console.error('Usage: ismou-pack-app <app folder> <output folder> [--bundle-base <url>]');
  process.exit(1);
}
const appFolder = resolve(appArgument);
const outFolder = resolve(outArgument);

const {
  format: _format,
  runtime: _runtime,
  bundle: _bundle,
  ...source
} = JSON.parse(await readFile(join(appFolder, PACKAGE_FILE), 'utf8'));
if (typeof source.core !== 'string' || !VERSION.test(source.core)) {
  console.error(
    `${PACKAGE_FILE} names no core version (\`core\`, e.g. "0.11.0"): the version of the core the app is built for.`,
  );
  process.exit(1);
}
if (!existsSync(join(appFolder, SERVER))) {
  console.error(`${appFolder} has no ${SERVER}: build it first (pnpm build).`);
  process.exit(1);
}

await mkdir(outFolder, { recursive: true });
const bundleName = `ismou-${source.id}-${source.version}.tar.gz`;
const bundleFile = join(outFolder, bundleName);
await createTar(
  { gzip: true, file: bundleFile, cwd: appFolder, portable: true },
  BUNDLED.filter((path) => existsSync(join(appFolder, path))),
);
const sha256 = createHash('sha256')
  .update(await readFile(bundleFile))
  .digest('hex');

const base = values['bundle-base'];
const appPackage = {
  ...source,
  format: FORMAT,
  runtime: RUNTIME,
  bundle: {
    url: base ? new URL(bundleName, base.endsWith('/') ? base : `${base}/`).href : bundleName,
    sha256,
  },
};
await writeFile(join(outFolder, PACKAGE_FILE), `${JSON.stringify(appPackage, null, 2)}\n`);
if (source.icon) {
  await mkdir(dirname(join(outFolder, source.icon)), { recursive: true });
  await copyFile(join(appFolder, source.icon), join(outFolder, source.icon));
}
console.info(
  `${source.name} ${source.version}, for core ${source.core}: ${bundleFile} (sha256 ${sha256})`,
);
