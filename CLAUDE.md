# Ismou SDK

The platform's packages (`packages/*`, published on npm as `@ismou-workspace/*`) and its documentation.

Read before changing anything:

- `docs/README.md`: the index of everything below.
- `docs/architecture/`: what the platform is, its repositories, enrollment, authentication, entities, the bar, settings, persistence.
- `docs/conventions/`: binding rules: libraries to use, naming, module layout, migrations, tests, the platform protocol.
- `docs/design-system.md`: how screens are built from `@ismou-workspace/ui`.

Each document lives in one repository, never copied: the core and each app document themselves in their own repository, and link here for the platform.

## Toolchain

Node 26 LTS (`.node-version`), pnpm 11. On this Windows machine Node 26 isn't the default. In Git Bash, `source ../scripts/env.sh` (the workspace folder's) puts it first, and pnpm works; in PowerShell, prefix commands with:

```powershell
$env:PATH="$env:APPDATA\fnm\node-versions\v26.14.0\installation;$env:PATH"
```

The workspace folder also has `scripts/status.sh` (every repository's state), `scripts/ship.sh` (push `main`, then the tag) and `scripts/bump-catalog.sh`; see its `CLAUDE.md`.

## Commands

- `pnpm install`
- `pnpm typecheck` / `pnpm test` / `pnpm lint` / `pnpm format`
- `pnpm build`: each package's `dist/` (compiled JavaScript and declarations), what npm gets
- `pnpm --filter @ismou-workspace/playground dev`: the design system's catalogue, a page per component with its states (http://localhost:5199). Private: never published. Its `test` opens every state in Chromium and audits it
- `node scripts/check-pack.mjs packages/*`: packs each package as the release does and checks the manifest and its files (the CI and release workflows run it)
- `pnpm bump <package...> <patch|minor|major>`: raises the version of the packages that changed (and of the dependents a new range needs); pushing to `main` publishes every version npm doesn't have yet

## Good to know

- Before releasing something other repositories render (`ui`, `mascot`), try it in an app against its packed tarball: a release can’t be fixed, only replaced. The whole chain, and its order: `docs/conventions/releasing.md`.
- Biome also formats Markdown: run `pnpm format` before `pnpm lint`, docs included.
- Relative imports name their file (`./entities.ts`): the compiler rewrites them to `.js`, which Node needs. `exports` point at the sources (this workspace), `publishConfig.exports` at `dist` (npm).
- The core and the apps use the published packages: a change here reaches them once released (`pnpm bump`, pushed): their `sdk-refresh` workflow takes releases within their catalog's ranges (`^0.5.0` takes `0.5.1`) and releases them; a release out of range (`0.6.0`) is bumped in their `pnpm-workspace.yaml` catalog by hand.
- The GitHub remotes are SHA-256 repositories: a fresh clone is fine, but a repository created with `git init` must use `--object-format=sha256` to push there.
