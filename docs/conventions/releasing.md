# Releasing

How a change reaches npm, the apps and the mobile apps, and the order that keeps it fast. Read it before releasing anything that crosses repositories.

## The chain

1. **Packages first, in dependency order**: `@ismou-workspace/mascot` (its own repository), then the SDK's packages (`ui` and the others, which depend on `mascot`), then the apps and the mobile apps that use them.
2. **A package is released by pushing to `main`** with a raised version (`pnpm bump <package> <patch|minor|major>` in the SDK; the version in `package.json` in the mascot's repository). Pushing is releasing: the workflow checks, builds, then publishes what npm doesn't have yet.
3. **Apps take the SDK's releases by themselves** (`sdk-refresh.yml`, hourly, within their catalog's ranges; also started at once with `gh workflow run sdk-refresh.yml -R ismou-workspace/<app>`). A release out of a range (`0.6.0` over `^0.5.0`), or a package pinned exactly (`mascot`), is bumped in the catalog by hand.
4. **An app is released by tagging** (`v0.2.0`, after the version in `ismou-app.json`), the tag pushed after its commit reached `main`.

## Before anything is on npm

`node sdk/scripts/local-packages.mjs` (from the workspace folder) packs the mascot, the SDK and the type packages and points every repository beside it at the tarballs, with nothing that can be committed; `--check` finds a stale one, `--off` undoes it (run it before changing branch).

## Before publishing

A released version can't be fixed, only replaced: npm keeps it listed (a deprecation needs a one-time code the agents don't have). So check what npm would serve before pushing:

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, then `node scripts/check-pack.mjs` (every release workflow runs it too): it packs each package the way the release does, then checks the manifest has no `workspace:` or `catalog:` left and every file it points at is in the tarball. A framework-free package passes `--import`: the tarball is installed in a throwaway folder and imported from Node, which catches what only a consumer sees (a JSON import Node can't load, a missing `exports` target).
- A change to a package that an app renders (`ui`, `mascot`) is tried in an app, **before** it is released, against the tarball: `pnpm pack` in the package, then `pnpm add <tarball>` in the app's checkout (undone after). The apps' tests find what the package's own can't, and a broken release costs another publish, 5 to 8 minutes, each.
- The consumers' catalogs list `@ismou-workspace/*` in `minimumReleaseAgeExclude`, so a release is usable the minute it is published. A repository without it (the lockfile refuses versions younger than a day) gets it, never hand-edited integrity hashes.

## Pushing

- Fetch and rebase before pushing: the refresh bots push to `main` too. Push `main` first, the tag last, so a rejected push never leaves a tag behind.
- Once pushed, it is released: don't watch the workflow runs. If an install 404s right after a publish, wait for the registry once (`scripts/wait-npm.sh` in the workspace), not in a loop of manual checks.

## Hash formats

The SDK and the apps are SHA-256 repositories, which `actions/checkout` can't fetch: their workflows check out with git itself. The mascot's repository is SHA-1 and uses `actions/checkout`. Never copy a workflow from one to the other without its checkout step changed.

## Prereleases

A version with a suffix (`1.0.0-next.1`) is a prerelease: npm gets it under the `next` tag, its GitHub release is marked as one, its image is tagged `next` instead of `latest`, the core's is not named in `ismou-release.json` (running cores aren't offered it), and `sdk-refresh` does nothing in a repository that holds one. Apps' bundles are named in `ismou-app.json` as usual. Versions are set by hand (`pnpm bump` refuses), and catalogs name the prerelease (`^1.0.0-next.1`): `^1.0.0` doesn't match it.
