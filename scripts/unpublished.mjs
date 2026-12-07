#!/usr/bin/env node
/**
 * Prints `packages=<folder> <folder>…`: the packages whose version npm doesn't have yet,
 * dependencies before their dependents (the release workflow publishes them in that order).
 * Private packages are left out.
 */
import { execFile } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const DEPENDENCY_FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];

async function published(name, version) {
  try {
    const { stdout } = await run('npm', ['view', `${name}@${version}`, 'version', '--json']);
    return stdout.trim() !== '';
  } catch (error) {
    // E404: the package itself isn't on npm yet.
    if (String(error.stderr ?? '').includes('E404')) return false;
    throw error;
  }
}

const packages = [];
for (const folder of await readdir('packages')) {
  const manifest = JSON.parse(await readFile(join('packages', folder, 'package.json'), 'utf8'));
  if (!manifest.private) packages.push({ folder, manifest });
}

const pending = [];
for (const entry of packages) {
  if (!(await published(entry.manifest.name, entry.manifest.version))) pending.push(entry);
}

// Dependencies first.
const names = new Set(pending.map(({ manifest }) => manifest.name));
const ordered = [];
const placed = new Set();
function place(entry) {
  if (placed.has(entry.manifest.name)) return;
  placed.add(entry.manifest.name);
  for (const field of DEPENDENCY_FIELDS) {
    for (const dependency of Object.keys(entry.manifest[field] ?? {})) {
      if (names.has(dependency))
        place(pending.find(({ manifest }) => manifest.name === dependency));
    }
  }
  ordered.push(entry);
}
for (const entry of pending) place(entry);

console.info(`packages=${ordered.map(({ folder }) => folder).join(' ')}`);
