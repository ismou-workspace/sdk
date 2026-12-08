# Overview

Ismou is a platform of independent **apps** that connect to a **core**.
The core manages accounts, permissions, enrolled apps and authentication (OAuth 2.1 + OpenID Connect), routes operations on the entities apps provide to each other, and keeps who they are shared with.
The core never knows any app or any entity in advance: apps are _enrolled_ at runtime by an administrator and bring their entity types; apps never know each other.

```
                 ┌──────────────────────────── core ─────────────────────────────┐
 browser ──────▶ │ web (React)  ──▶  api (Hono)                                  │
                 │                   ├─ accounts, permissions, browser sessions  │
                 │                   ├─ apps, entity types, consents, shares     │
                 │                   └─ authorization server (oidc-provider)     │
                 └────────────────────────────────────────────────────────────────┘
            OAuth / OIDC ▲   │ security events,          ▲ entities (relay, account's token)
     (private_key_jwt)   │   ▼ provider calls            │
                 ┌───────┴──────── contacts app ───┐ ┌────┴──────── calendar app ───┐
 browser ──────▶ │ web ──▶ api (@ismou-workspace/app-server)│ │ web ──▶ api                  │
                 └──────────────────────────────────┘ └──────────────────────────────┘
```

## Repositories

Every part is a repository of the [`ismou-workspace`](https://github.com/ismou-workspace) organization: a package set, or an app. The packages are published on npm under `@ismou-workspace/*`; the apps take them from there.

| Repository                                                                                                                                                                | Holds                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`sdk`](https://github.com/ismou-workspace/sdk)                                                                                                                           | The platform's packages, each released on its own, and this documentation (architecture, conventions, design system).                                                    |
| [`core`](https://github.com/ismou-workspace/core)                                                                                                                         | The core: its API and web client, its Docker image (a whole Ismou), the production compose file.                                                                         |
| [`contacts`](https://github.com/ismou-workspace/contacts), [`drive`](https://github.com/ismou-workspace/drive), [`calendar`](https://github.com/ismou-workspace/calendar) | An app each, and the entity types it provides (`@ismou-workspace/<app>-contracts`, published for the apps using them).                                                   |
| [`google`](https://github.com/ismou-workspace/google)                                                                                                                     | The Google bridge: an app providing outside data (Google contacts and calendars) to the others, keeping none of it.                                                      |
| [`office`](https://github.com/ismou-workspace/office)                                                                                                                     | Office: opens and previews other apps' files with an ONLYOFFICE Document Server.                                                                                         |
| [`artemis`](https://github.com/ismou-workspace/artemis)                                                                                                                   | Artemis: an AI assistant (Claude), which searches the web, runs code, follows skills and remembers; with pictures (Brave Search, OpenAI) and dictation (Groq or OpenAI). |
| [`notes`](https://github.com/ismou-workspace/notes)                                                                                                                       | Notes: pages of rich text edited together live (`notes.note`), with pictures, versions, labels, a trash.                                                                 |
| [`pass`](https://github.com/ismou-workspace/pass)                                                                                                                         | Pass: a password manager, end-to-end encrypted (its server reads nothing), with a browser extension for Chrome and Firefox filling passwords, codes and passkeys.        |
| [`mobile`](https://github.com/ismou-workspace/mobile)                                                                                                                     | The Android apps (Expo), sharing one Ismou account on the device: Artemis's first (see [Clients](clients.md)).                                                           |

The packages of `sdk`:

| Package                         | Role                                                                                                                                                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@ismou-workspace/contracts`    | The platform's language: accounts, permissions, entity types, envelopes and shares, protocol paths and payloads, API DTOs. Pure, isomorphic.                                                                     |
| `@ismou-workspace/translations` | English/French texts shared by web clients: everyday words, the design system's, the platform's (core permissions, share levels, activity).                                                                      |
| `@ismou-workspace/ui`           | Design system: theme tokens, components, layout (see [Design system](../design-system.md)).                                                                                                                      |
| `@ismou-workspace/server-kit`   | Node plumbing shared by every API: SQLite + Drizzle bootstrap, error handling, validation, cookies, static SPA serving, server lifecycle, bundler (`ismou-bundle-server`), packer (`ismou-pack-app`).            |
| `@ismou-workspace/app-server`   | What makes a server _an app of the platform_: key and manifest, enrollment, OAuth client (openid-client), app sessions, the core relay, security events, providers, permission guard, tables.                    |
| `@ismou-workspace/app-client`   | What makes any client, web or native, talk to its app: the transport, typed calls, the app session, entities through the relay, the launcher, the directory, live updates. Headless (see [Clients](clients.md)). |
| `@ismou-workspace/app-react`    | What makes a web client _an app of the platform_: session provider, unenrolled page, redirect to sign-in, sign-out, the share and picker dialogs, the assistant's dock; with `app-client`'s calls and hooks.     |
| `@ismou-workspace/web-kit`      | Browser plumbing shared by every web client (navigation, forms), with `app-client`'s typed fetch and query client.                                                                                               |
| `@ismou-workspace/test-kit`     | Test helpers: servers on ephemeral ports, a cookie-jar browser that follows cross-origin redirects.                                                                                                              |
| `@ismou-workspace/tsconfig`     | Shared TypeScript configurations.                                                                                                                                                                                |

An app repository holds `api/` (Hono server: API, platform routes, serves the built web client), `web/` (Vite + React client), `contracts/` (its entity types, its own API's DTOs and, when a native client uses it, its own client: see [Clients](clients.md)), `ismou-app.json` and `icon.svg` (how the marketplace shows it; `pnpm package` adds its bundle, see [Marketplace](marketplace.md)) and a `Dockerfile` (to run it on a server of its own).

Dependency direction: `apps → sdk`, never `sdk → apps`, never `app → other app` (but an app may use the entity types another publishes): an app reaches another app's entities through the core only, never knowing which app provides them (see [Entities](entities/README.md)). The core and the platform packages never import a type package.

One app may offer itself as the platform's **assistant**: every other app shows it in a dock at its bottom, telling it what the page shows (see [Assistant](assistant.md)). The platform names no assistant; Artemis is one.

The core web client hosts two interfaces: see [The core web client](https://github.com/ismou-workspace/core/blob/main/docs/core-web.md).
