# Activity log

Two kinds of logs, kept apart:

- **Request logs** (technical, for operators): every server writes one JSON line per request to stdout with **pino** (`createLogger` and `createRequestLogging` in `server-kit`, wired by `createApiApp({ logger })`): method, path (never the query string), status, duration, request id (`X-Request-Id`), plus the stack of unexpected errors. Headers, cookies and bodies are never logged, and pino redacts `authorization`, `cookie`, `password` and `secret` fields as a safety net. `pnpm dev` pipes the lines through `pino-pretty`; production keeps raw JSON for a collector.
- **Activity log** (what an administrator reads): who did what, from which app. Kept by the core in SQLite (`activity_events`), read in Settings › Admin › Activity with `admin:logs:read`.

An event (`packages/contracts/src/activity.ts`): `id` (UUID v4), `occurredAt`, `level` (`info` | `warn` | `error`), `action` (`<namespace>:<event>`, see the conventions), `accountId` (who acted, nullable: a failed sign-in with an unknown email has none), `appId` (`null` = the core itself), `viaAppId` (through whom it was done: `artemis` when Artemis acted for the account, or an app) and `details` (a small JSON object, at most 2 KB, never a secret). `accountId` and `appId` are **not foreign keys**: the history outlives deleted accounts and revoked apps. Names are resolved when reading (`account`, `app` in the response are `null` once gone: "Deleted account", "Deleted app"), and the deletion events themselves keep the name in their details.

- **Core events** are recorded where they happen, by the services, through an injected `recordActivity` (`ActivityLog.record`). Recording never breaks the action: a failure is logged and swallowed.
- **Apps report their own events** server to server: `POST /api/activity-reports` (`ActivityReport`), authenticated with the app's `client_credentials` access token (Bearer, like the storage API), hence CSRF-exempt. The core records them with the app's id, and only in the app's own namespaces: those of the entity types it provides (`calendar` for `calendar.event`). Anything else is a `403`. A report may name `viaAppId`, `artemis` or an enrolled app only. `@ismou-workspace/app-server` gives apps `platform.activity.record({ level, action, accountId?, details? })`: fire and forget, never throws, failures logged with pino.
- **Reading**: `GET /api/activity-events` (`admin:logs:read`) filters by `accountId`, `appId` (or `core`), `viaAppId`, `level` (a **minimum**: `warn` returns warnings and errors), `action`, `from` / `to` (inclusive instants), newest first, 50 per page, with an opaque `cursor` (`nextCursor`) pointing past the last event (time, then id).
- **Retention**: events older than 90 days are purged at startup and then daily (an unref'd timer).

| Action                         | Level | Account                  | App / details                                                              |
| ------------------------------ | ----- | ------------------------ | -------------------------------------------------------------------------- |
| `account:registered`           | info  | the new account          |                                                                            |
| `account:signed-in`            | info  | the account              |                                                                            |
| `account:sign-in-failed`       | warn  | the account, if known    | `{ email }` tried (never the password)                                     |
| `account:signed-out`           | info  | the account              | from the core or an app (single sign-out)                                  |
| `account:profile-updated`      | info  | the account              | `{ fields }` changed                                                       |
| `account:password-changed`     | info  | the account              |                                                                            |
| `account:password-reset`       | info  | the account              |                                                                            |
| `account:data-exported`        | info  | the account              |                                                                            |
| `account:devices-signed-out`   | info  | the account              | all other devices                                                          |
| `account:trash-emptied`        | info  | the account              |                                                                            |
| `account:deleted`              | info  | the deleted account      | `{ name, email }`                                                          |
| `admin:password-reset-created` | info  | the administrator        | `{ targetAccountId }`                                                      |
| `admin:backup-made`            | info  | who asked, if anyone     |                                                                            |
| `admin:backup-failed`          | error | who asked, if anyone     |                                                                            |
| `admin:backup-updated`         | info  | the administrator        | its settings                                                               |
| `admin:backup-restored`        | info  | who asked                |                                                                            |
| `app:restored`                 | info  | the administrator        | the app; `{ name }`                                                        |
| `admin:permissions-changed`    | info  | the administrator        | `{ targetAccountId, added, removed }`                                      |
| `app:enrolled`                 | info  | the administrator        | the app; `{ name, url, permissions, provides }`                            |
| `app:updated`                  | info  | —                        | the app; `{ name, url, permissions, provides }`                            |
| `app:update-pending`           | warn  | —                        | the app; `{ name, url, permissions, provides }`                            |
| `app:update-approved`          | info  | the administrator        | the app; `{ name, url, permissions, provides }`                            |
| `app:revoked`                  | info  | the administrator        | the app; `{ name, url, filesDeleted }`                                     |
| `app:consented`                | info  | the account              | the app; `{ permissions }`                                                 |
| `app:consent-denied`           | info  | the account              | the app                                                                    |
| `app:reordered`                | info  | the administrator        | —                                                                          |
| `storage:file-uploaded`        | info  | —                        | the app; `{ fileId, visibility, size }`                                    |
| `storage:file-deleted`         | info  | —                        | the app; `{ fileId }`                                                      |
| `entity:shared`                | info  | the account sharing      | the consumer app; `{ type, providerId, entityId, accountId, permissions }` |
| `entity:unshared`              | info  | the account unsharing    | the consumer app; `{ type, providerId, entityId, accountId }`              |
| `contacts:contact-created`     | info  | the creator              | reported by the contacts app; `{ contactId }`                              |
| `contacts:contact-deleted`     | info  | the account deleting it  | reported by the contacts app; `{ contactId }`                              |
| `drive:file-uploaded`          | info  | the uploader             | reported by the drive; `{ itemId, parentId, size }`                        |
| `drive:item-deleted`           | info  | the account deleting it  | reported by the drive; `{ itemId, kind, count }`                           |
| `drive:item-copied`            | info  | the account copying it   | reported by the drive; `{ itemId, copyId, count }`                         |
| `notes:note-created`           | info  | the creator              | reported by Notes; `{ noteId }`                                            |
| `notes:note-trashed`           | info  | the account trashing it  | reported by Notes; `{ noteId, title }`                                     |
| `notes:note-restored`          | info  | the account restoring it | reported by Notes; `{ noteId }`                                            |
| `notes:note-deleted`           | info  | the account deleting it  | reported by Notes; `{ noteId, title }`                                     |

The other actions the platform knows are listed in `ACTIVITY_ACTIONS` (contracts) and translated in `@ismou-workspace/translations`.
