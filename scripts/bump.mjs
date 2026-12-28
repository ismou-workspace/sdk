#!/usr/bin/env node
/**
 * Raises the version of the named packages, each released on its own: pushing to `main` then
 * publishes every package whose version npm doesn't have yet (`.github/workflows/release.yml`).
 *
 * A package depending on a raised one (`workspace:^`) is published with a range of the version it
 * was built against (`^0.5.0`). When the new version falls out of that range (`0.6.0`), the
 * dependent gets a patch release too, so it is published with the new range: apps never end up
 * with two copies of a package. This goes on through their own dependents.
 *
 * Usage: pnpm bump <package...> <patch|minor|major>
 *   pnpm bump ui patch               (@ismou-workspace/ui 0.5.0 → 0.5.1)
 *   pnpm bump contracts app-server minor
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const LEVELS = ['patch', 'minor', 'major'];
const SCOPE = '@ismou-workspace/';
const DEPENDENCY_FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];

const args = process.argv.slice(2);
const level = args.at(-1);
const names = args.slice(0, -1).map((name) => (name.startsWith(SCOPE) ? name : SCOPE + name));
if (!LEVELS.includes(level) || names.length === 0) {
  console.error('Usage: pnpm bump <package...> <patch|minor|major> (e.g. pnpm bump ui patch)');
  process.exit(1);
}

const packages = new Map();
for (const folder of await readdir('packages')) {
  const file = join('packages', folder, 'package.json');
  const manifest = JSON.parse(await readFile(file, 'utf8'));
  packages.set(manifest.name, { file, manifest, from: manifest.version });
}
for (const name of names) {
  if (!packages.has(name)) {
    console.error(`No package ${name}: ${[...packages.keys()].join(', ')}`);
    process.exit(1);
  }
}

function raise(version, by) {
  // Prereleases are numbered by hand: raising one here would silently release it as stable.
  if (version.includes('-')) {
    console.error(`${version} is a prerelease: set the next version by hand.`);
    process.exit(1);
  }
  const [major, minor, patch] = version.split('-')[0].split('.').map(Number);
  if (by === 'major') return `${major + 1}.0.0`;
  if (by === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/** Whether `^from` (what dependents were published with) accepts `to`. */
function caretAccepts(from, to) {
  const [a, b, c] = from.split('-')[0].split('.').map(Number);
  const [x, y, z] = to.split('-')[0].split('.').map(Number);
  if (a !== 0) return x === a && (y > b || (y === b && z >= c));
  if (b !== 0) return x === 0 && y === b && z >= c;
  return x === 0 && y === 0 && z === c;
}

/** By package: how much it is raised (an index of `LEVELS`), and why. */
const raised = new Map();
const queue = names.map((name) => [name, level, `${level} asked`]);
while (queue.length > 0) {
  const [name, by, reason] = queue.shift();
  const entry = packages.get(name);
  // Raised already, at least as much: nothing more to do.
  if ((raised.get(name)?.level ?? -1) >= LEVELS.indexOf(by)) continue;
  raised.set(name, { level: LEVELS.indexOf(by), reason });
  const next = raise(entry.from, by);
  entry.manifest.version = next;
  if (caretAccepts(entry.from, next)) continue;
  for (const [dependent, { manifest }] of packages) {
    const uses = DEPENDENCY_FIELDS.some((field) =>
      manifest[field]?.[name]?.startsWith('workspace:'),
    );
    if (uses) queue.push([dependent, 'patch', `${name} ${next} is out of ^${entry.from}`]);
  }
}

for (const [name, { file, manifest, from }] of packages) {
  if (!raised.has(name)) continue;
  await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
  console.info(`${name} ${from} → ${manifest.version} (${raised.get(name).reason})`);
}

// The contracts' version is the platform's: `PLATFORM_VERSION` follows it.
const contracts = packages.get(`${SCOPE}contracts`);
if (raised.has(contracts.manifest.name)) {
  const file = join('packages', 'contracts', 'src', 'platform.ts');
  const source = await readFile(file, 'utf8');
  await writeFile(
    file,
    source.replace(
      /PLATFORM_VERSION = '[^']*'/,
      `PLATFORM_VERSION = '${contracts.manifest.version}'`,
    ),
  );
}
console.info('Commit and push to main: the release workflow publishes them.');
