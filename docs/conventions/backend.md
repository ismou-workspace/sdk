# Backend layout (`api/` of an app or of the core)

```
api/
  drizzle.config.ts          drizzle-kit configuration (schema = src/database/schema.ts)
  drizzle/                   generated migrations: never edited by hand
  src/
    main.ts                  config → database (and its secret box, see Credentials) → app → server. No logic.
    <app>.config.ts          load<App>Config(environment = process.env): typed config
    <app>.app.ts             create<App>App({ database, config, logger? }): composition root
    <app>.manifest.ts        (apps only) the AppManifest
    database/schema.ts       re-exports every table of the app and of its packages
    database/<app>-database.ts   <App>Database type + open<App>Database(config)
    modules/<module>/
      <entity>.entity.ts     one Drizzle table
      <entity>.repository.ts data access only; returns contract types
      <module>.service.ts    business rules; no HTTP context, no SQL
      <module>.routes.ts     HTTP only: validate input, call the service, return DTOs
  test/                      mirrors src/; test/support/ holds helpers
```

Every server's public URL is `PUBLIC_URL` (an app's may carry a base path: `appUrlVariable`, and every address on it comes from `appEndpoint`); apps also take `CORE_URL`, and optionally `CORE_INTERNAL_URL` (where their server reaches the core directly, set by the core for the apps it runs), and nothing else of the platform: never another app's address (other apps' entities come through the core, see [Platform protocol](platform-protocol.md)). An app's composition root takes an optional `fetch` (outbound HTTP to the core), which tests give a test core.

**Layering**

- Routes, middleware and cookies own the HTTP `Context`. Services and repositories never see it: they take and return plain values.
- Repositories map rows to **contract types** (`@ismou-workspace/contracts`), or to a named interface for internal records. Drizzle row types never leave them.
- IDs come from the entity: `text().primaryKey().$defaultFn(() => randomUUID())`.

**Providers**

- A provider answers for the call's `ownerId` only, and for what lies `within` the call's shared entity (`contains`). A handler answers `404` for what the owner doesn't have; the platform turns it into `410` when the entity itself is missing (see `docs/architecture/entities/operations.md`). It never reads shares, and records the acting account (`actorId`) and app (`appId`) as the creators.
- Data is validated with the type package's input schemas: an invalid input is a `400`.
- **Live updates** (see [Live updates](../architecture/live-updates.md)): the provider routes report what they write. The app reports every other change of what it serves, right after it is stored, with `platform.changes`: its jobs, its inbound paths, its own routes, and what an operation changes besides its entity. Many entities at once are one change with `id: null` within their nearest common parent, never hundreds of ids. A change of the app's own data (not entities) reports its topic for the account it concerns, or for every account (`null`) when everyone using the app shows it.

**Repositories and absence**

- Verbs: `create`, `update`, `delete*`, `find*`, `list*`, `count*`, `replace*`, and `consume*` for single-use records. The suffix names the selection (`deleteExpired`, `findByEmail`).
- An absent record is `undefined`, never `null`. `findX` returns `X | undefined`. `getX` (services) throws a 404 `HTTPException`.
- `null` is reserved for nullable _fields_ (for example, a contact's optional email).

**Factories and routes**

- Repositories take the database. Every other factory takes one options object named `<Factory>Options` (for example `createAccountService({ accounts, revokeGrants })`).
- Guarded routes use `createRequirePermissions(...)`, which sets `current: AccountWithPermissions` in the Hono variables (`RequirePermissionsEnv`).
- Route responses are typed with `satisfies <ContractType>`.

**Errors and composition**

- Errors are `HTTPException` from `hono/http-exception`, serialized by `server-kit`'s error handler.
- A server fetching something of the web for a client (an email's remote pictures, a site's icon) goes through `fetchFromPublicWeb` (`server-kit`): public addresses only, checked at each connection and redirect (whatever a client names, the server never reaches its own network), the types and size asked only. Pictures are `PUBLIC_IMAGE_TYPES` (never SVG), served back with `Content-Security-Policy: default-src 'none'; sandbox` and `X-Content-Type-Options: nosniff`.
- The composition root builds the server with `server-kit`'s `createApiApp`: logging, secure headers, CSRF on `/api/*`, routes, web client and JSON errors. It is the only place that wires dependencies.

**Logging**

- Two logs, never mixed. **Request logs** are technical: `main.ts` creates one pino logger (`createLogger({ name })`) and passes it to the composition root, which hands it to `createApiApp` and to whatever logs failures. No `console.*` in servers. The **activity log** is for administrators: who did what, from which app (see `docs/architecture/`).
- Never log secrets, passwords, tokens, cookies, `Authorization` headers or request bodies; log ids rather than personal data. Request lines carry the path, never the query string.
- Services record activity through an injected `recordActivity` (core) or `platform.activity.record` (apps). Both never throw: an activity that can't be recorded is logged, and the action it describes still succeeds. Record after the change succeeded, with the acting account; keep what a deletion erases (a name) in `details`.

## A module of modules

A part of the core large enough to have modules of its own (Artemis) is one folder of `modules/` holding them, composed by one function of its own (`createArtemis`). It reaches the rest of the core only through the ports it declares (`platform.ts`), which a sibling module implements.
