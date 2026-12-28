# Naming

- **Files:** `kebab-case`, with a role suffix after a dot:

  | Suffix            | Role                                                |
  | ----------------- | --------------------------------------------------- |
  | `*.entity.ts`     | One Drizzle table.                                  |
  | `*.repository.ts` | Data access.                                        |
  | `*.service.ts`    | Business rules.                                     |
  | `*.routes.ts`     | HTTP routes.                                        |
  | `*.middleware.ts` | Hono middleware.                                    |
  | `*.gateway.ts`    | Outbound HTTP to another server.                    |
  | `*.client.ts`     | A protocol client built on a library.               |
  | `*.provider.ts`   | A configured library server (oidc-provider).        |
  | `*.providers.ts`  | What an app provides, by entity type (`Providers`). |
  | `*.mapper.ts`     | An outside service's data ↔ the entity contracts.   |
  | `*.adapter.ts`    | Glue implementing a library's storage or interface. |
  | `*.cookies.ts`    | Cookie definitions.                                 |
  | `*.config.ts`     | Environment configuration.                          |
  | `*.app.ts`        | Composition root.                                   |
  | `*.manifest.ts`   | App manifest.                                       |
  | `*.plugin.ts`     | A build-tool (Vite) plugin.                         |

  Web files use `*.page.tsx`, `*.api.ts`, `app.router.tsx`, `app.paths.ts` and `use-*.ts` (hooks). React components live in `kebab-case.tsx` and export a `PascalCase` component.
- **Identifiers:** types and components in `PascalCase`; functions and variables in `camelCase`; constants in `UPPER_SNAKE_CASE`. A zod schema is `PascalCaseSchema`, and its inferred type has the same name without `Schema`.
- **Factories:** named `createX`, returning plain objects, with `type X = ReturnType<typeof createX>`. No classes, except `Error` subclasses.
- **One concept, one name.** The person is an **Account** (never "user" in code; "User" exists only as display text in translations). Don't create variants of an entity type: compose them (`{ account, permissions }`).
  - "Session" vocabulary:
    - `BrowserSession`: the core's own sign-in.
    - `AppSession`: what an app stores.
    - `NativeSession`: what a native client gets of an app session (its token).
    - `AppSessionState`: what an app tells its web client.
- **Sign-in vocabulary:** `signIn`, `signOut` and `register`, never login/logout.
- **Core permissions:** `<namespace>[:<resource>]:<action>`, lowercase. The action is `read`, `write` or a sensitive verb.
- **Entity types:** `<namespace>.<name>` (`calendar.event`); their permissions `<type>:<permission>` (`calendar.event:write`), lowercase kebab-case, never naming an instance: per-entity access is sharing, kept by the core (see `docs/architecture/`).
- **Share levels**, not "roles": `reader`, `writer`, `manager`, and only in web clients. Servers, types and providers speak permissions.
- **Activity actions:** `<namespace>:<event>`, lowercase kebab-case, the event in the past tense and naming its object when the namespace holds several (`account:signed-in`, `app:enrolled`, `contacts:contact-created`); a failure says so (`account:sign-in-failed`, level `warn`). The core's namespaces are `account`, `admin`, `app`, `directory`, `entity`, `storage`; an app reports only in the namespaces of the types it provides (`contacts:*` for `contacts.contact`). Known actions are listed in `ACTIVITY_ACTIONS` (contracts) and translated in `@ismou-workspace/translations`; an unknown one is shown raw.
- **Tools:** lowercase words joined by underscores (`create_folder`); the model sees `<namespace>_<tool>`.
- **Live updates:** a provider **reports** a change (`platform.changes`, `ChangeReport`), the core **streams** notices (`EntityNotice`, `TopicNotice`, `PlatformNotice`). Topics are lowercase kebab-case nouns (`labels`, `preferences`), the root of their query keys.
- **Durations:** `*_TTL_MS` constants, always milliseconds.
- **Cookies:** always `createHttpOnlyCookie({ owner, purpose })`, which produces `ismou_<owner>_<purpose>`.
- **Exports:** no default exports, except where a tool requires them (config files).
