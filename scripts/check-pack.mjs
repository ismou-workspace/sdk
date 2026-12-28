#!/usr/bin/env node
/**
 * Checks what npm would serve, before anything is published: packs each given package folder
 * (default: the current one; private packages are skipped) the way the release does, then checks
 * the packed manifest: no `workspace:` or `catalog:` left in the dependencies, every file the
 * manifest points at (`exports`, `main`, `types`) in the tarball. With `--import`, also installs
 * the tarball in a throwaway folder and imports each export from Node, the way a consumer would.
 *
 * Usage: node scripts/check-pack.mjs [--import] [folder...]
 *   node scripts/check-pack.mjs packages/*      (the SDK)
 *   node scripts/check-pack.mjs --import        (a framework-free package, as the mascot)
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const tryImport = args.includes('--import');
const folders = args.filter((argument) => !argument.startsWith('--'));
const failures = [];

/** Every relative file path in a manifest's `exports` value. */
function targets(value) {
  if (typeof value === 'string') return value.startsWith('./') ? [value] : [];
  if (value && typeof value === 'object') return Object.values(value).flatMap(targets);
  return [];
}

for (const folder of folders.length > 0 ? folders : ['.']) {
  const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
  if (manifest.private) continue;
  const work = mkdtempSync(join(tmpdir(), 'check-pack-'));
  try {
    execFileSync('pnpm', ['pack', '--pack-destination', work], {
      cwd: folder,
      stdio: 'pipe',
      shell: process.platform === 'win32',
    });
    const tarball = readdirSync(work).find((file) => file.endsWith('.tgz'));
    const inside = `node_modules/${manifest.name}`;
    const unpacked = join(work, inside);
    mkdirSync(unpacked, { recursive: true });
    // Relative paths, from the folder: GNU tar reads `C:` as a host name.
    execFileSync('tar', ['-xzf', tarball, '-C', inside, '--strip-components=1'], { cwd: work });
    const packed = JSON.parse(readFileSync(join(unpacked, 'package.json'), 'utf8'));
    const problems = [];

    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const [name, range] of Object.entries(packed[field] ?? {})) {
        if (/^(workspace|catalog):/.test(range)) problems.push(`${field}.${name} is "${range}"`);
      }
    }
    const files = [...targets(packed.exports), packed.main, packed.types].filter(Boolean);
    for (const file of files) {
      if (!file.includes('*') && !existsSync(join(unpacked, file)))
        problems.push(`${file} is not in the tarball`);
    }
    if (files.length === 0)
      problems.push('the manifest points at no file (no exports, main or types)');

    if (tryImport && problems.length === 0) {
      const exported = Object.keys(
        typeof packed.exports === 'object' && !('default' in packed.exports)
          ? packed.exports
          : { '.': 1 },
      );
      writeFileSync(
        join(work, 'consumer.mjs'),
        `${exported
          .filter((key) => !key.includes('*'))
          .map((key) => `await import(${JSON.stringify(packed.name + key.slice(1))});`)
          .join('\n')}\n`,
      );
      try {
        execFileSync(process.execPath, [join(work, 'consumer.mjs')], { cwd: work, stdio: 'pipe' });
      } catch (error) {
        problems.push(
          `Node can't import it: ${
            String(error.stderr ?? error.message)
              .trim()
              .split('\n')[0]
          }`,
        );
      }
    }
    // biome-ignore lint/suspicious/noConsole: a command line tool
    console.log(
      problems.length === 0
        ? `ok   ${packed.name}@${packed.version}`
        : `FAIL ${packed.name}@${packed.version}\n     ${problems.join('\n     ')}`,
    );
    if (problems.length > 0) failures.push(packed.name);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
process.exit(failures.length === 0 ? 0 : 1);
