#!/usr/bin/env node
/**
 * Makes every repository use the packages of the working trees beside this one, before anything is
 * on npm: packs the mascot, the SDK and the apps' type packages into `sdk/.packs/`, then points
 * the repositories at the tarballs with `overrides` in their `pnpm-workspace.yaml`.
 *
 * Nothing of it can be committed: the block is hidden from git by a clean filter, and the
 * lockfile is marked `skip-worktree`. `--off` undoes both; run it before changing branch.
 *
 * Usage: node scripts/local-packages.mjs [--only core,mail] [--no-install] [--reuse] [--off] [--check]
 *   (none)        pack everything, point every repository at it, install
 *   --only        these repositories only (everything is still packed)
 *   --no-install  write the overrides, don't install
 *   --reuse       point at the tarballs packed last time, without packing again
 *   --off         take the overrides away and give the lockfiles back to git
 *   --check       say which repositories use which tarballs, and fail if one is stale
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SDK = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(process.env.ISMOU_ROOT ?? dirname(SDK));
const PACKS = join(SDK, '.packs');
const SCOPE = '@ismou-workspace/';

/** The repositories using the packages. The mascot comes first, for the SDK. */
const CONSUMERS = [
  'core',
  'calendar',
  'contacts',
  'drive',
  'google',
  'mail',
  'mobile',
  'notes',
  'office',
  'pass',
  // New in chapter 10; left out while the folder doesn't exist.
  'dav',
];
/** The published packages that aren't the SDK's: they depend on `contracts` and libraries only. */
const TYPE_PACKAGES = [
  'calendar/contracts',
  'contacts/contracts',
  'core/artemis-contracts',
  'drive/contracts',
  'mail/contracts',
  'notes/contracts',
  // For the phone (`pass-contracts/items`); it also takes `app-client`.
  'pass/contracts',
];
/** Never needed to build a type package. */
const TEST_ONLY = /^(vitest|jsdom|@testing-library\/)/;

const START = '# >>> local packages (scripts/local-packages.mjs): never committed';
const END = '# <<< local packages';
const FILTER = 'ismou-local-packages';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'] });
const ask = (command, args, cwd) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 2 ** 30 }).trim();
// biome-ignore lint/suspicious/noConsole: a command line tool
const say = (line) => console.log(line);

/** The `catalog:` block of a `pnpm-workspace.yaml`, by package name. */
export function readCatalog(yaml) {
  const catalog = {};
  let inside = false;
  for (const line of yaml.split('\n')) {
    if (/^\S/.test(line)) inside = line.startsWith('catalog:');
    const entry =
      inside && line.match(/^\s+["']?([^"':\s][^"':]*)["']?:\s*["']?([^"'#]+?)["']?\s*$/);
    if (entry) catalog[entry[1]] = entry[2];
  }
  return catalog;
}

export function withoutBlock(yaml) {
  const start = yaml.indexOf(START);
  if (start < 0) return yaml;
  const end = yaml.indexOf(END, start);
  return yaml.slice(0, start) + yaml.slice(end + END.length + 1);
}

/** The file with its `overrides`, always last. */
export function withBlock(yaml, overrides) {
  const own = withoutBlock(yaml);
  if (/^overrides:/m.test(own)) throw new Error('It has `overrides` already: merge them by hand.');
  const lines = Object.entries(overrides).map(([name, target]) => `  "${name}": "${target}"`);
  return `${own.replace(/\n*$/, '\n')}${[START, 'overrides:', ...lines, END].join('\n')}\n`;
}

/** Packs a folder; the file's name carries its contents, so pnpm never reuses an older one. */
function pack(folder, packed) {
  const { name } = readJson(join(folder, 'package.json'));
  const work = join(PACKS, 'work');
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  run('pnpm', ['pack', '--pack-destination', work], folder);
  const tarball = readdirSync(work).find((file) => file.endsWith('.tgz'));
  const from = join(work, tarball);
  const hash = createHash('sha256')
    .update(execFileSync('tar', ['-tzf', from]))
    .update(execFileSync('tar', ['-xzOf', from], { maxBuffer: 2 ** 30 }))
    .digest('hex')
    .slice(0, 10);
  const short = name.slice(SCOPE.length);
  const file = `${short}-${hash}.tgz`;
  // Older tarballs stay: a repository not installed again this time still points at one.
  renameSync(from, join(PACKS, file));
  rmSync(work, { recursive: true, force: true });
  packed[name] = file;
}

const overridesFor = (folder, packed) =>
  Object.fromEntries(
    Object.entries(packed).map(([name, file]) => [
      name,
      `file:${relative(folder, join(PACKS, file))}`,
    ]),
  );

function packMascot(packed) {
  const mascot = join(ROOT, 'mascot');
  if (!existsSync(join(mascot, 'node_modules'))) run('pnpm', ['install'], mascot);
  run('pnpm', ['build'], mascot);
  pack(mascot, packed);
}

function packSdk(packed) {
  point(SDK, packed);
  install(SDK);
  run('pnpm', ['build'], SDK);
  const folders = readdirSync(join(SDK, 'packages')).map((name) => join('packages', name));
  run('node', ['scripts/check-pack.mjs', ...folders], SDK);
  for (const folder of folders) {
    if (!readJson(join(SDK, folder, 'package.json')).private) pack(join(SDK, folder), packed);
  }
}

/** Builds the type packages in a workspace of their own: two apps may use each other's. */
function packTypes(packed) {
  const stage = join(PACKS, 'types');
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  for (const path of TYPE_PACKAGES) {
    const repository = join(ROOT, path.split('/')[0]);
    const catalog = readCatalog(readFileSync(join(repository, 'pnpm-workspace.yaml'), 'utf8'));
    const target = join(stage, path.replace('/', '-'));
    cpSync(join(ROOT, path), target, {
      recursive: true,
      filter: (source) => !/[/\\](node_modules|dist|test)$/.test(source),
    });
    const manifest = readJson(join(target, 'package.json'));
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
      for (const [name, range] of Object.entries(manifest[field] ?? {})) {
        if (field === 'devDependencies' && TEST_ONLY.test(name)) delete manifest[field][name];
        else if (range === 'catalog:') {
          if (!catalog[name]) throw new Error(`${path}: ${name} is not in its catalog.`);
          manifest[field][name] = catalog[name];
        }
      }
    }
    writeJson(join(target, 'package.json'), manifest);
  }
  writeJson(join(stage, 'package.json'), {
    name: 'local-types',
    private: true,
    packageManager: readJson(join(SDK, 'package.json')).packageManager,
  });
  writeFileSync(
    join(stage, 'pnpm-workspace.yaml'),
    withBlock('packages:\n  - "*"\n', overridesFor(stage, packed)),
  );
  run(
    'pnpm',
    ['install', '--no-frozen-lockfile', '--ignore-scripts', '--prefer-offline', ...PATIENT],
    stage,
  );
  // A package its chapter hasn't moved yet may not build against the new contracts (Mail's
  // `inputs`, Artemis's bridge types): it is left out, and its users stay on the npm version.
  for (const path of TYPE_PACKAGES) {
    const folder = join(stage, path.replace('/', '-'));
    try {
      run('pnpm', ['run', 'build'], folder);
    } catch {
      say(`skipped ${path}: it doesn't build yet`);
      continue;
    }
    pack(folder, packed);
  }
}

const gitPath = (folder, path) =>
  resolve(folder, ask('git', ['rev-parse', '--git-path', path], folder));

/** Hides the block from git, and the lockfile it makes. */
function hide(folder) {
  const attributes = gitPath(folder, 'info/attributes');
  const line = `pnpm-workspace.yaml filter=${FILTER}`;
  const known = existsSync(attributes) ? readFileSync(attributes, 'utf8') : '';
  if (!known.includes(line)) {
    mkdirSync(dirname(attributes), { recursive: true });
    writeFileSync(attributes, `${known}${known && !known.endsWith('\n') ? '\n' : ''}${line}\n`);
  }
  ask(
    'git',
    ['config', `filter.${FILTER}.clean`, `sed '/^# >>> local packages/,/^# <<< local packages/d'`],
    folder,
  );
  ask('git', ['config', `filter.${FILTER}.smudge`, 'cat'], folder);
  if (tracksLockfile(folder))
    ask('git', ['update-index', '--skip-worktree', 'pnpm-lock.yaml'], folder);
}

/** A repository that has never been released has no committed lockfile yet. */
const tracksLockfile = (folder) => ask('git', ['ls-files', 'pnpm-lock.yaml'], folder) !== '';

/** Without the repository's own type packages: an override would replace its `workspace:` link. */
export function foreignPacks(folder, packed) {
  const own = TYPE_PACKAGES.filter((path) => join(ROOT, path.split('/')[0]) === folder)
    .map((path) => join(ROOT, path, 'package.json'))
    .filter(existsSync)
    .map((file) => readJson(file).name);
  return Object.fromEntries(Object.entries(packed).filter(([name]) => !own.includes(name)));
}

function point(folder, packed) {
  const file = join(folder, 'pnpm-workspace.yaml');
  hide(folder);
  const overrides = overridesFor(folder, foreignPacks(folder, packed));
  writeFileSync(file, withBlock(readFileSync(file, 'utf8'), overrides));
}

/** Few downloads at once: on a slow line a large binary never finishes among many. */
const PATIENT = ['--network-concurrency=4'];
const install = (folder) =>
  run('pnpm', ['install', '--no-frozen-lockfile', '--prefer-offline', ...PATIENT], folder);

function off(folder) {
  const file = join(folder, 'pnpm-workspace.yaml');
  const yaml = readFileSync(file, 'utf8');
  // Never pointed: its lockfile is not ours to check out.
  if (!yaml.includes(START)) return;
  writeFileSync(file, withoutBlock(yaml));
  if (!tracksLockfile(folder)) return rmSync(join(folder, 'pnpm-lock.yaml'), { force: true });
  ask('git', ['update-index', '--no-skip-worktree', 'pnpm-lock.yaml'], folder);
  ask('git', ['checkout', '--', 'pnpm-lock.yaml'], folder);
}

/** What a repository points at that is no longer there. */
function check(folder) {
  const yaml = readFileSync(join(folder, 'pnpm-workspace.yaml'), 'utf8');
  const targets = [...yaml.matchAll(/": "file:([^"]+)"/g)].map(([, path]) => path);
  const stale = targets.filter((path) => !existsSync(resolve(folder, path)));
  const state = targets.length === 0 ? 'npm' : stale.length > 0 ? 'STALE' : 'local';
  say(
    `${state.padEnd(6)} ${relative(ROOT, folder)}${stale.map((path) => `\n       ${path}`).join('')}`,
  );
  return stale.length === 0;
}

function packEverything() {
  const packed = {};
  packMascot(packed);
  packSdk(packed);
  packTypes(packed);
  writeJson(join(PACKS, 'packs.json'), packed);
  return packed;
}

function main(args) {
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1]?.split(',') : undefined;
  const unknown = only?.filter((name) => !CONSUMERS.includes(name));
  if (unknown?.length)
    throw new Error(`Unknown: ${unknown.join(', ')}. One of ${CONSUMERS.join(', ')}.`);
  const consumers = (only ?? CONSUMERS).map((name) => join(ROOT, name)).filter(existsSync);
  if (args.includes('--check')) {
    const fine = [SDK, ...consumers].map(check);
    process.exitCode = fine.every(Boolean) ? 0 : 1;
    return;
  }
  if (args.includes('--off')) {
    for (const folder of only ? consumers : [SDK, ...consumers]) off(folder);
    return;
  }
  for (const folder of [SDK, ...consumers]) {
    const branch = ask('git', ['branch', '--show-current'], folder);
    if (branch !== 'redesign')
      throw new Error(`${relative(ROOT, folder)} is on ${branch}, not redesign.`);
  }
  mkdirSync(PACKS, { recursive: true });
  const list = join(PACKS, 'packs.json');
  const packed = args.includes('--reuse') ? readJson(list) : packEverything();
  for (const folder of consumers) {
    point(folder, packed);
    if (!args.includes('--no-install')) install(folder);
  }
  say(`${Object.keys(packed).length} packages packed, ${consumers.length} repositories on them.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
