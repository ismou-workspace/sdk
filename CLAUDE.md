# Ismou SDK

The platform's packages (`packages/*`, published on npm as `@ismou-workspace/*`) and its documentation.

Read before changing anything:

- `docs/README.md`: the index of everything below.
- `docs/architecture/`: what the platform is, its repositories, enrollment, authentication, entities, persistence.
- `docs/conventions/`: binding rules: libraries to use, naming, module layout, migrations, tests, the platform protocol.
- `docs/design-system.md`: how screens are built from `@ismou-workspace/ui`.

Each document lives in one repository, never copied: the core and each app document themselves in their own repository, and link here for the platform.

## Toolchain

Node 26 LTS (`.node-version`), pnpm 11. On this Windows machine Node 26 isn't the default; run pnpm from PowerShell, prefixing commands with:

```powershell
$env:PATH="$env:APPDATA\fnm\node-versions\v26.14.0\installation;$env:PATH"
```

The Git Bash shell can't run pnpm (its PATH points at the wrong Node): use it for git and file work only.

## Commands

- `pnpm install`
- `pnpm typecheck` / `pnpm test` / `pnpm lint` / `pnpm format`
- `pnpm build`: each package's `dist/` (compiled JavaScript and declarations), what npm gets
- `pnpm --filter @ismou-workspace/playground dev`: the frame and the search palette of every app on sample data (http://localhost:5199; `?app=drive&search=widget&filter=documents` opens a given state). Private: never published
- `pnpm bump <package...> <patch|minor|major>`: raises the version of the packages that changed (and of the dependents a new range needs); pushing to `main` publishes every version npm doesn't have yet

## Good to know

- Biome also formats Markdown: run `pnpm format` before `pnpm lint`, docs included.
- Relative imports name their file (`./entities.ts`): the compiler rewrites them to `.js`, which Node needs. `exports` point at the sources (this workspace), `publishConfig.exports` at `dist` (npm).
- The core and the apps use the published packages: a change here reaches them once released (`pnpm bump`, pushed): their `sdk-refresh` workflow takes releases within their catalog's ranges (`^0.5.0` takes `0.5.1`) and releases them; a release out of range (`0.6.0`) is bumped in their `pnpm-workspace.yaml` catalog by hand.
- The GitHub remotes are SHA-256 repositories: a fresh clone is fine, but a repository created with `git init` must use `--object-format=sha256` to push there.
