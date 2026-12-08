#!/usr/bin/env node
/**
 * Packs a built app for the marketplace (docs/architecture/marketplace.md): its bundle, a
 * `.tar.gz` of its built files laid out like its folder, and its package file (`ismou-app.json`)
 * naming it, with its icon. The output folder is a repository: publish it on any web server.
 *
 * The app's folder holds its package file as written by hand (`AppPackageSourceSchema`; what a
 * previous pack added is ignored), and is built already (`pnpm build`). The pack adds what nobody
 * writes: the format, the runtime, the bundle, and the platform version the app speaks, the
 * version of `@ismou-workspace/contracts` its server was built with. With `--bundle-base`, the
 * package names the bundle at that URL (where a release publishes it); without, next to the
 * package file.
 *
 * Usage: ismou-pack-app <app folder> <output folder> [--bundle-base <url>]
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { findPackageJSON } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  APP_BUNDLE_FOLDERS,
  APP_BUNDLE_SERVER,
  APP_PACKAGE_FILE,
  APP_PACKAGE_FORMAT,
  APP_RUNTIME,
  AppPackageSchema,
  AppPackageSourceSchema,
  PACKED_FIELDS,
} from '@ismou-workspace/contracts';
import { c as createTar } from 'tar';

const CONTRACTS = '@ismou-workspace/contracts';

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

const written = JSON.parse(await readFile(join(appFolder, APP_PACKAGE_FILE), 'utf8'));
for (const field of PACKED_FIELDS) delete written[field];
const parsed = AppPackageSourceSchema.safeParse(written);
if (!parsed.success) {
  console.error(`${APP_PACKAGE_FILE} is invalid: ${parsed.error.message}`);
  process.exit(1);
}
const source = parsed.data;
if (!existsSync(join(appFolder, APP_BUNDLE_SERVER))) {
  console.error(`${appFolder} has no ${APP_BUNDLE_SERVER}: build it first (pnpm build).`);
  process.exit(1);
}

// The platform version the server speaks: the contracts its own package resolves.
const server = pathToFileURL(join(appFolder, 'api', 'package.json'));
const contractsManifest = findPackageJSON(CONTRACTS, server);
if (!contractsManifest) {
  console.error(`${appFolder}/api doesn't depend on ${CONTRACTS}: it can't say what it speaks.`);
  process.exit(1);
}
const { version: platform } = JSON.parse(await readFile(contractsManifest, 'utf8'));

await mkdir(outFolder, { recursive: true });
const bundleName = `ismou-${source.id}-${source.version}.tar.gz`;
const bundleFile = join(outFolder, bundleName);
await createTar(
  { gzip: true, file: bundleFile, cwd: appFolder, portable: true },
  APP_BUNDLE_FOLDERS.filter((path) => existsSync(join(appFolder, path))),
);
const sha256 = createHash('sha256')
  .update(await readFile(bundleFile))
  .digest('hex');

const base = values['bundle-base'];
const appPackage = AppPackageSchema.parse({
  ...source,
  format: APP_PACKAGE_FORMAT,
  platform,
  runtime: APP_RUNTIME,
  bundle: {
    url: base ? new URL(bundleName, base.endsWith('/') ? base : `${base}/`).href : bundleName,
    sha256,
  },
});
await writeFile(join(outFolder, APP_PACKAGE_FILE), `${JSON.stringify(appPackage, null, 2)}\n`);
if (source.icon) {
  await mkdir(dirname(join(outFolder, source.icon)), { recursive: true });
  await copyFile(join(appFolder, source.icon), join(outFolder, source.icon));
}
console.info(
  `${source.name} ${source.version}, speaking platform ${platform}: ${bundleFile} (sha256 ${sha256})`,
);
