# Core updates

The core updates itself from Settings › Admin › Ismou, without anyone touching its container: a small **launcher** in the image runs a version of the core, from the image or from the volume, restarts the process on a new one, and goes back to the previous one if the new one doesn't start.

```
 container ─▶ node dist/launcher.mjs ─▶ (child process, IPC) the core: /app, or /data/core/versions/<version>
```

## Releases

A release of the core is a `.tar.gz` laid out like the image's `/app` (`dist/server.mjs`, `drizzle/`, `web/`, `version.json`), attached to a GitHub release, and `ismou-release.json` on the core repository's `main` (`CORE_RELEASES_URL` overrides it), naming it (fields a core doesn't know are ignored):

| Field                  | What                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `version`              | The core's version.                                                                    |
| `platform`             | The platform version it speaks (`PLATFORM_VERSION`): which apps run on it.             |
| `runtime`              | What the release needs of the image (`CORE_RUNTIME = 1`: Node 26, its native modules). |
| `notes`                | The release's page, linked from the update.                                            |
| `highlights`           | What changed, a few lines by language (the repository's `highlights.json`).            |
| `bundle.url`, `sha256` | The bundle; the core refuses a file without that SHA-256.                              |

A version tag (`v0.11.0`) makes the core's release workflow build the image, pack the bundle (`pnpm --filter @ismou-workspace/core-api package`) and commit `ismou-release.json`. A release needing another runtime is listed as unavailable, saying why: that one comes with a new image. A core that can't update itself says why too (`reason`).

## Updating

`GET /api/core/update` (`CORE_UPDATE_API_PATHS.update`, `admin:apps:read`; `?fresh=true` reads the release again, cached 10 minutes otherwise) answers `CoreStatus`: the running version, whether this core can update itself (`updatable`: it runs under the launcher), the latest release (`up-to-date`, `available` with the installed apps that don't run on it as they are, `unavailable` with why), the update in progress, and the last one's outcome.

`POST` (`admin:apps:write`) starts it (`202`), refused (`409`) without a launcher, while one runs, while an app installs or updates, during a backup or a restore, or with nothing to update to. In the background, the core:

1. downloads the bundle into `CORE_HOME` (`/data/core`) and checks its SHA-256 (`downloading`);
2. unpacks it into `CORE_HOME/versions/<version>`, the image's `node_modules` linked in (`installing`);
3. asks the launcher to switch (`{ type: 'ismou:update', version, folder }` over IPC; `restarting`).

The launcher stops the core, copies its database to `CORE_HOME/backup`, starts the new version and waits for it to say it listens (`{ type: 'ismou:ready' }`, within 3 minutes). Then it records the switch (`CORE_HOME/launcher.json`: `current`, `lastUpdate`) and removes older versions. If the new version exits or stays silent, the launcher restores the database, records the update `rolled-back` with the end of its error output, and starts the previous version again: Settings › Admin › Ismou says so.

At boot, the launcher runs the version `launcher.json` names, unless the image's own is later (a new image wins over the volume). A version failing to start three times in a row falls back to the image's. Migrations run as at any start: from the version's `drizzle/`.

The web client asks again every moment while the update runs and the core restarts, and reloads once the new version answers (its web client changed too), saying so.

## With the apps

Each package names the platform version it speaks, and each core release its own (see [Marketplace](marketplace.md#app-repositories)). Before updating, the core lists the installed apps that don't run on the release as they are (`apps`): with the release of each that does, which the core installs right after restarting (`updatesTo`), or none yet: that app waits (`waiting`) and installs its release once its repository offers it. Every other app keeps running. One button updates Ismou and brings them along. An app update needing a later core says so, beside it and in the updates bar. The core and the apps never update at the same time: the API refuses it (`409`), and the buttons wait, saying why.

## Restoring by hand and on a new server

A restore is staged by the core and applied by its launcher's next start ([Restoring](persistence-and-runtime.md#restoring)). Without a launcher Ismou refuses it: the backup's files aren't a data folder to copy back (the stored files are outside `core.db`, the app keys sealed). Restore it on a server running the image, which is also how a new server takes over:

1. Put `ismou.key` in place as `<DATABASE_PATH>.key` (or give its content as `SECRET_KEY`) and make the backups folder reachable.
2. Start Ismou and create an account.
3. In Settings › Admin › Backup, choose the location, then restore.
