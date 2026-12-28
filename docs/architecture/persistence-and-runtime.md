# Persistence and runtime

## Persistence

- One SQLite file per app (`DATABASE_PATH`), through **Drizzle ORM** on `better-sqlite3`.
- Entities are Drizzle tables declared in `*.entity.ts`. Packages may contribute tables (`@ismou-workspace/app-server` exports `platformTables`); the app aggregates everything in `src/database/schema.ts`.
- `drizzle-kit generate` writes SQL migrations into the app's `api/drizzle/`. They're applied automatically at startup. Never edit or hand-write them.

## Runtime and deployment

- Node 26 LTS, ESM, TypeScript 7.
- The SDK's packages are published compiled (`dist/`); within a repository, its own packages are used as TypeScript sources. APIs are bundled with esbuild into `dist/server.mjs` (native `better-sqlite3` and `sharp` stay external). Web clients are built by Vite into `web/dist`, served by the API with SPA fallback.
- Each `Dockerfile` (build context = repository root) produces a small image: bundled server, web build, migrations, production `node_modules` for native modules, a `/data` volume for SQLite. The core's is all a deployment needs; the apps' run an app on a server of its own.
- `pnpm package` packs a built app into its marketplace bundle (`dist/`). In production, the core runs the apps installed from the marketplace as processes of its own, their files and data in `/data/apps` (see [Marketplace](marketplace.md)); the core's `deploy/docker-compose.yml` runs it.

## Backups

Backups are Ismou's own (Settings › Admin › Backup, `admin:apps:write`): every night at 03:00 of the server's time, or on Sundays, kept 7, 31 or 366 days and never fewer than the last three. They go to `BACKUP_FOLDER` (`backups/` beside the database by default), or the folder the page names; put it on another disk than the data.

A backup is a folder named after its time, `<folder>/<YYYY-MM-DDTHH-mm-ssZ>/`, written under `.partial-` and renamed once whole:

```
manifest.json
core.db          the core's database, the stored files' content taken out
files/<id>       each stored file
apps/<app id>/   the data and bundle of each app the core runs
keys.sealed      the apps' key files, sealed with the core's key
```

Databases are copied with `VACUUM INTO` while everything keeps running, checked and hashed; a file unchanged since the last backup is a hard link. A backup holds no session and no key in clear. It doesn't hold the server's key either: download it (`ismou.key`, Settings › Admin › Backup) and keep it elsewhere. Without it, a backup can't be restored. Apps hosted elsewhere are not covered. A failed backup is recorded and notifies the administrators of the apps.

## Restoring

From Settings › Admin › Backup, while Ismou runs: it checks the backup (a later version's, or another key without its `ismou.key`, is refused; with `SECRET_KEY`, set it to that key first) and stages it in `CORE_HOME`, then stops; the launcher starts it again and the data takes its place by renames, resumed if interrupted. Everyone is signed out. What was there stays in `CORE_HOME/before-restore/` for seven days.

See [Core updates](core-updates.md#restoring-by-hand-and-on-a-new-server) for a new server.
