# Marketplace

Ismou installs like one web app (one container, one port, one volume), and its administrators install applications from it in a click, as Nextcloud does. Applications that run elsewhere (another server, a container of their own, `pnpm dev`) enroll as before. Both kinds speak the same protocol: the marketplace only changes **who starts the server**.

```
 browser ─▶ TLS proxy (Caddy, Coolify…) ─▶ Ismou :8080 ─┬─▶ the core's pages and API
                                                        └─▶ /apps/<id>/… ─▶ the app's server (127.0.0.1:<port>)
 an app elsewhere ◀── the same protocol ──▶ the core
```

| An app                   | Runs                                                    | Lives at                                   | Enrolled                                          | Trusted because                                                          |
| ------------------------ | ------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------------ |
| from the marketplace     | as a process of the core, from the bundle it downloaded | `<core URL>/apps/<id>` (`installedAppUrl`) | by the core, once it runs                         | its repository is one administrators trust                               |
| anywhere else (external) | wherever someone runs it                                | any URL, its own origin or a path          | by an administrator, from its address or manifest | an administrator reviewed its manifest (see [Enrollment](enrollment.md)) |

**Addressing.** The core addresses the apps it runs under a path of its origin (`/apps/<id>`, the default), or each on a subdomain of its host (`https://<id>.<core host>`): an administrator switches in Admin › Marketplace (`MARKETPLACE_API_PATHS.addressing`, `installedAppUrl(coreUrl, id, mode)`). Each installed app's subdomain needs a DNS record (one each, or a wildcard `*.<core host>`) and a certificate in the TLS proxy, which passes it to the core: a wildcard certificate, or one per subdomain (on Coolify, the subdomains listed in the core's domains). Before switching to them, the core asks for `addressingProbe` on every installed app's subdomain and expects its own answer: a missing record, certificate or proxy route refuses the switch, naming the hosts, and no app moves. On subdomains, it installs a new app only once that app's subdomain answers the same way. Switching restarts every app at its new address and moves its enrollment there (its consents stay; its accounts sign in again, through the core's session); old addresses redirect to the new ones. On subdomains, each app has an origin of its own: a page of one app can no longer act as another, nor as the core. External apps keep their own address.

So a small organization runs one container; a large one runs each app on servers of its own (its Docker image, `ghcr.io/ismou-workspace/<app>`) and enrolls them by address. Both mix freely.

## App repositories

A repository is an address the core reads files from (`repositoryFilesUrl`): a GitHub repository (`https://github.com/owner/repo`, its default branch) or one of its folders (`…/tree/<branch>/<folder>`), read from `raw.githubusercontent.com`; any other URL is the folder holding the files (a web server, GitHub Pages, a release's folder). It describes one app in its `ismou-app.json` (`APP_PACKAGE_FILE`, `AppPackageSchema`):

| Field                  | What                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| `id`, `name`           | The app's id (its manifest's) and name.                                                                        |
| `description`          | Shown in the marketplace.                                                                                      |
| `version`              | Shown, and compared with what is installed (an update is offered when it is later).                            |
| `platform`             | The platform version the app speaks, written by `ismou-pack-app`: see below.                                   |
| `format`               | The file's own format (`APP_PACKAGE_FORMAT = 3`), written by `ismou-pack-app`.                                 |
| `icon`                 | An SVG of the repository, from the file's folder.                                                              |
| `runtime`              | The runtime the bundle was built for (`APP_RUNTIME`, below). Another one is listed as unavailable, saying why. |
| `bundle.url`, `sha256` | The bundle: an https URL, or a path of the repository. The core refuses a file without that SHA-256.           |

An app's repository holds the file as written by hand (`AppPackageSourceSchema`: `id`, `name`, `description`, `version`, `icon`); `ismou-pack-app` adds the rest, never written by hand (`PACKED_FIELDS`), and its release workflow commits the result. A core ignores fields it doesn't know: a later format may add some without cutting older cores off, and changes `format` only to break.

Repositories are listed with what they offer, read again every few minutes; one that can't be read says why. Removing a repository keeps its apps running.

**Formats.** A core reads the package format it knows (`APP_PACKAGE_FORMAT`) only. An older one is listed as unavailable ("packed for an older Ismou": the app's repository needs a new release); a newer one too ("newer than this Ismou reads": the core needs an update).

**The platform version.** What the core and the apps say to each other is `@ismou-workspace/contracts`, and only that: the core's own pages speak a language of its own, in its repository. So the contracts' version is the protocol's (`PLATFORM_VERSION`, which `pnpm bump` writes): an app speaks the one its server was built with (`ismou-pack-app` reads it, `platform`), a core the one it was built with (its release file says it too). The core's own version doesn't matter to the apps: a release of it that changes nothing they share leaves them be.

**Compatibility** (`platformCompatibility(app, core)`): an app runs on a core speaking the same breaking line, the first non-zero number of their platform versions, as Cargo reads semver (`1.4.2` and `1.9.0` share one, `0.11.3` and `0.12.0` don't), and no older than the version it speaks (it may use what that one added). The core and the apps take the platform's patches by themselves (their `sdk-refresh` workflow), so a core speaking an app's patch comes out with it:

| `platformCompatibility` | When                                                       | The marketplace                                                                        |
| ----------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `compatible`            | same breaking line, the core at the app's version or later | installs it, offers it as an update                                                    |
| `core-outdated`         | the app speaks a later version                             | doesn't offer it: "Needs the Ismou update", the core's update first                    |
| `app-outdated`          | the app speaks an earlier breaking line                    | doesn't offer it: "Made for an older Ismou", until the app's repository releases again |

Listings carry it (`compatibility`), installations their offered update with it (`update: { version, platform, compatibility }`), and the core refuses an incompatible install or update (`409`) whatever the client says. An installed app that doesn't run on the core (the core was updated across a breaking line) isn't started: it is `waiting`, and the core installs the release of it that does as soon as its repository offers one (at start, and each time it reads the repositories), with no administrator: they chose the app, and it can't run otherwise. Every other update waits for an administrator.

**Icons.** The core serves every app's icon itself, from a copy it takes from the app (`APP_PROTOCOL_PATHS.icon`) each time the app starts: an app that is stopped, updating or waiting keeps its icon everywhere.

**Built-in repositories.** Every core lists Ismou's own apps (Drive, Mail, Artemis, Calendar, Contacts, Notes, Office, the Google bridge, in that order, first in the marketplace): the core's list of them is a file of its own, read at start. A built-in repository (`builtIn`) can't be removed. Where an administrator added one already, by an address the core reads the same files from, that one becomes built-in, and the apps installed from it stay as they are.

**Trust.** Every repository is trusted: the core runs what it publishes, under its own origin, where an app's pages could act as anyone signed in to Ismou. Administrators add only repositories they trust as much as Ismou itself; the dialog says so. An app from elsewhere goes the external way, on its own origin.

## Bundles and the runtime

A bundle is a `.tar.gz` of the app's built files laid out like its folder in this repository: `api/dist/server.mjs` (`APP_BUNDLE_SERVER`, the server bundled into one file), `api/drizzle/` (migrations), `web/dist/` (the web client), `api/templates/` (Office's). The defaults of the app's configuration find everything there without being told.

The **runtime** is what the core gives the apps it runs, which bundles count on (`APP_RUNTIME = 1`): Node 26, and the native modules `better-sqlite3` and `sharp`, which a bundle leaves out (`--external`: it can't ship binaries for every system). The core links its own (`APP_RUNTIME_MODULES`, its `node_modules` by default) into each bundle. Drive's `ffmpeg-static` is not part of it: Drive the core runs makes no video thumbnails.

`pnpm build && pnpm package` packs an app (`ismou-pack-app`, of `@ismou-workspace/server-kit`) into `dist/`: the bundle, the `ismou-app.json` naming it (with its SHA-256), and the icon. That folder is a repository: publish it anywhere. The first-party apps publish on GitHub: a version tag (`v0.2.0`) makes their release workflow attach the bundle to a GitHub release and commit the `ismou-app.json` naming it (`--bundle-base https://github.com/ismou-workspace/<app>/releases/download/<tag>/`) to `main`, so the repository's own address (`https://github.com/ismou-workspace/<app>`) is its marketplace entry. Each app's `test/app-package.test.ts` checks its package file against its manifest, and its `icon.svg` against the mark the design system draws for it (`@ismou-workspace/ui/favicons/<id>.svg`): the marketplace shows the repository's file, the app switcher and Admin the one the app serves, and both are the same. Their `sdk-refresh` workflow copies the mark again when a release of `@ismou-workspace/ui` redraws it.

**Icons** (an app's, its kinds', the services it provides) keep their address from one release to the next: they are served with `createSvgImageRoutes` (`@ismou-workspace/server-kit`), inert and revalidated before each use (`no-cache` and an ETag, a `304` while unchanged), so a new icon shows as soon as its release runs.

## Installing

1. In Admin › Marketplace, an administrator (`admin:apps:write`) installs a repository's app. The core reads its package again and checks that no app is installed or enrolled with its id. It records the installation (`installations`) and answers at once (`202`, `installing`).
2. In the background (`marketplace.service.ts`, `deploy`): it downloads the bundle and checks its SHA-256 (`app-package.gateway.ts`), unpacks it into `<APPS_FOLDER>/<id>/bundle-<hash>/` (files and folders only, within a size: `app-bundle.store.ts`), and links the runtime's modules in.
3. It starts the server (`starting`): a process of its own (`app-process.supervisor.ts`), in the app's data folder `<APPS_FOLDER>/<id>/data/` (its working directory: its SQLite database goes there), on a free port of the loopback interface, with `PORT`, `PUBLIC_URL` (`<core URL>/apps/<id>`), `CORE_URL`, `CORE_INTERNAL_URL` (`http://127.0.0.1:<core port>`) and `NODE_ENV`, nothing else of the core's environment. It runs once its manifest answers.
4. It removes the app's previous files, and enrolls the app from its address, as the administrator who installed it (`running`). If that fails (its types conflict with another app's), it runs unenrolled, and the marketplace offers **Enroll**, which opens the review.

The marketplace shows each installation's state (`installing`, `starting`, `running`, `stopped`, `failed`, with why, `incompatible`) and asks again while one settles.

**Updating** downloads the repository's current bundle, stops the running server and starts the new one; its data stays. The app's new manifest applies as any update does: what widens its trust waits for an administrator (see [Enrollment](enrollment.md)). Updates wait for an administrator, always: on Admin › Applications (above the apps, from one update on, a bar updating them all) and in the marketplace. No app is installed, updated or uninstalled while the core updates itself, nor the core while an app installs or updates (see [Core updates](core-updates.md)). The first-party apps publish a release by themselves when one of the platform's packages within their ranges comes out (their `sdk-refresh` workflow). **Restart** (`installationRestart`, in Admin › Marketplace and Admin › Applications) stops the installed version's server and starts it again, never updating it (after a failure, or to pick up what it reads only as it starts). **Uninstalling** revokes the app, stops its server and removes its files; with **delete its data**, its data folder and its files on the core too.

When the core starts, it starts every installed app (`startInstalled`). When it stops, they stop; killed outright, its IPC channel to them closes and they stop themselves (`startHttpServer`).

## Running apps

- **Routing** (`installed-app.proxy.ts`): `/apps/<id>/…` goes to the app's server as it is, path included (the app serves under its base path, see below), with `X-Forwarded-Host`, `-Proto` and `-For`. WebSocket upgrades go the same way (`installed-app.upgrade.ts`: Notes edits together over one), their cookies filtered alike; the app checks their `Origin` itself, as no CSRF protection covers them. The app's own stack answers (its headers, its CSRF protection); the core's stays out. An installed app that isn't running answers `503`; any other path is the core's.
- **Cookies**: on one origin, the browser sends every cookie of the platform with every request. The platform names them after their owner (`ismou_<owner>_<purpose>`, `createHttpOnlyCookie`): an installed app gets its own only, never the core's session nor another app's, and a cookie it sets under another name is dropped. The ids `core` and `oidc` are the core's: no app taking one is installed.
- **Reaching each other**: the core reaches an installed app on the loopback interface (`createRoutedFetch`, routes from `internalRoutes`): only the origin changes. The app reaches the core at `CORE_INTERNAL_URL`: `@ismou-workspace/app-server` routes its requests there; browsers, tokens and the issuer keep `CORE_URL`. Neither depends on the public URL resolving from the server (a TLS proxy, a hairpin the host refuses).
- **Supervision**: a server that exits by itself starts again, after 1, 2, 4… seconds; after 5 times in a row it is `failed`, with the end of its error output. One that ran a minute has its count reset.
- **Sandbox** (`APP_SANDBOX`, on by default): each server runs under Node's permission model. It reads its bundle, its data folder and the runtime's modules only, writes in its data folder only, and starts no process nor worker; native modules and the network are allowed. It shields the core's database and the other apps from a broken app; it is no boundary against a hostile one, which the origin it shares already rules out (see **Trust**).

### Apps under a base path

An app's URL is an origin, maybe followed by a base path (`normalizeAppUrl`, `appBasePath`). Everything follows from `PUBLIC_URL`:

- **Server** (`createApiApp`): routes are declared from `/` and served under the base path; the core passes paths on unchanged. CSRF checks the URL's origin. `appEndpoint(appUrl, path)` builds every address on an app (manifest, redirect URI, icons, templates) and refuses one leading off it.
- **Web client**: the server writes `<base href="<base path>/">` into `index.html` (`withBaseElement`); Vite builds with relative asset addresses (`base: './'`); the router's `basename` and every API call (`appPath`, through `fetchJson`, `uploadForm`, `relayed`) read it (`appBasePath`). The Vite dev server serves at the root, as before.
- **Sign-in** returns only within the app (`return_to` under its base path); cookies keep `Path=/` (`__Host-` needs it, and paths would not keep apps apart on one origin anyway).
- On the core's origin, an app may live at `/apps/<its id>` only: the core's own pages and API stay its own. The review of an app there warns (`shares_core_origin`).

## Deploying

The core's image (`ghcr.io/ismou-workspace/core`) is all there is: `PUBLIC_URL`, a volume on `/data` (its database, and the installed apps in `/data/apps`), port 8080 behind a TLS proxy.

```sh
docker run -d -p 8080:8080 -v ismou:/data -e PUBLIC_URL=https://ismou.example.com ghcr.io/ismou-workspace/core
```

`deploy/docker-compose.yml` does the same (`ISMOU_URL`), with an ONLYOFFICE Document Server for Office under the `office` profile; Office's address of it and its secret are then set in Office › Settings. On **Coolify** (Dokploy, Portainer…), deploy it as any one-container app: a domain on port 8080, a persistent volume on `/data`. Nothing else: no Docker socket, no wildcard DNS. Apps on subdomains add each app's subdomain to the core's domains.

Locally, each app's `pnpm dev` runs it as its own watched server, enrolled by address: the external way. The core's Vite server passes `/apps` on to the core API, so the marketplace works in development too: `pnpm build && pnpm package` in an app, serve its `dist/` over HTTP, and add that address as a repository.

## Not yet

- Packages can't ask administrators for values: an app needing some lets administrators set them in its own settings (the Google bridge's OAuth client, Office's Document Server; `requireAdministrator`).
- Bundles are checked against the hash their package names, read over HTTPS from a trusted repository; they are not signed.
- Backups of the volume are the host's business.
