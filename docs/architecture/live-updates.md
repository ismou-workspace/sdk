# Live updates

Pages refresh by themselves when what they show changes: on another device, in another app, or on a server alone (a mail arriving, a preview drawn). One convention for the whole platform, written once in the SDK and the core: apps only say what changed outside the platform's own paths.

## Principles

1. **The provider tells, the core routes, the page refetches.** Whoever changes data says so. The core alone knows who may hear it (owners, shares, consents, token scopes), so it alone fans out. Pages never take data from a notice: they refetch through the relay, whose checks every read already passes.
2. **Notices are thin.** A notice names what changed (`type`, `providerId`, `ownerId`, `id`, the kind of change), never its data. One gone astray tells at most that something the account can already read changed.
3. **Best effort.** A page that may have missed notices (the core restarted, it slept too long) gets a `reset` and refetches what it shows. A page still refetches what its own changes touched, as before.
4. **One stream per page, through the relay.** The browser holds no core token: the stream is a relayed core endpoint, like the entities.
5. **No code for the common case.** Writes through the core report themselves (`@ismou-workspace/app-server`), and every entity query refreshes itself (`@ismou-workspace/app-client`).

```
 provider's server                     core                                 page (any app)
 provider route ok ─┐                                                       PlatformProvider
 platform.changes ──┴─ POST /api/change-reports ─▶ change hub ◀── GET <app>/api/core/changes
  (batched, the ancestors       (client_credentials)   │ checks: provides the type,      (the relay adds the
   read from the provider)                             │ the owner consented to read it   session's token)
                                                       │ audience: the owner, and whoever
                                                       │ holds a share on it or above it
                                                       │ each stream: its account heard,
                                                       │ its scope reads the type
                                                       └── SSE: id, event, data ─────────▶ refetch ['entities', type]
                                                                                          (and the types in it)
```

## Reporting (`@ismou-workspace/app-server`)

- **Writes through the core report themselves.** The provider routes report every write that succeeded: a creation (`created`), an update (`updated`; a move also within the place it left), a deletion (`deleted`, within where it was), and an operation declared as a write (any permission but `read`) sent by any method but `GET` (`updated`, its entity).
- **The app reports the rest** with `platform.changes`, right after the change is stored: what its jobs, its inbound paths (a mail delivered) and its own routes change, and what its operations change besides their entity (a copy, a folder's emails):
  - `platform.changes.entity({ type, ownerId, id, change, parentId? })`: `id: null` names some entities of the type, too many to name, within `parentId` (a folder emptied, a mailbox's emails marked read). `parentId` is where it lies; left out, the provider's `read` says (give it for a deletion, which can't be read anymore).
  - `platform.changes.topic(accountId, topic)`: data of the app's own (its labels, its preferences), not entities; `accountId: null` for data every account using the app shows (settings for all, what administrators share). A topic is the root of the query keys of that data in the app's web client (`['labels', …]`), lowercase kebab-case, never one of the platform's (`RESERVED_TOPICS`), and declared in the app's contracts.
- **Fire and forget.** Reports never throw nor slow a request: they leave in batches every 50 ms, each change once, and failures are logged. A report past the core's rate waits the `Retry-After` it answers and goes again.
- **Ancestors.** Whoever holds a share on an entity or on what it lies within hears of its changes: the platform names those entities (`ancestors`, nearest first), reading them parent by parent with the provider's `read`. A provider answering in one query (a folder tree) or whose reads are dear (a bridge) implements `TypeProvider.ancestors`.

## Routing (the core)

`POST /api/change-reports` (`CORE_CHANGE_PATHS.reports`), with the app's `client_credentials` token:

- an entity change is kept only for a type the app provides, whose ancestors are of the type's parent types, for an owner who allowed the app to read that type. It goes to the owner, and to the accounts holding a share on the entity or on one of its ancestors; some entities unnamed (`id: null`) also go to the accounts holding a share on any of the owner's entities of that type, or of a type living in it, at that provider (one of them may be among those changed);
- a topic goes to that app's own streams of that account, if it allowed the app, or of every account (`accountId: null`);
- at most 500 changes a report, and a rate per app (`429` past it, with `Retry-After`).

The core reports its own changes itself: a share given or taken (`access`, to the account it concerns and the owner), the apps changing (`platform: apps`, to every stream), an account changing (`platform: account`, to its streams).

## The stream

`GET /api/changes` (`CORE_CHANGE_PATHS.stream`, relayed at `APP_PROTOCOL_PATHS.coreRelay`): server-sent events for an account's access token only (no entity grant, no app token, no core session).

| Event          | Data                                         | The page refetches                                                      |
| -------------- | -------------------------------------------- | ----------------------------------------------------------------------- |
| `entity`       | `{ type, providerId, ownerId, id, change }`  | `['entities', type]` and the types living in it                         |
| `entity`       | `change: 'access'`                           | `['entities']` and `['entity-sharing']`                                 |
| `topic`        | `{ topic }`                                  | `[topic]`                                                               |
| `platform`     | `{ scope: 'apps' }` / `{ scope: 'account' }` | `['entity-types']`, `['launcher']` / `['app-session']`, `['directory']` |
| `reset`        | `{}`                                         | every query                                                             |
| `notification` | `NotificationNotice`                         | nothing: it is shown (see [Notifications](notifications.md))            |

- **Who hears what.** An entity notice reaches a stream whose account is in the audience and whose token's scope reads the type: the calendar's pages hear of contacts, mail's don't hear of files.
- **Resuming.** Each event has an `id`, and a stream starts with where it stands (an `id:` alone), so a page that heard nothing yet resumes too. A stream opened with `Last-Event-ID` gets what it missed, from the last 2048 notices of the last 5 minutes (`CHANGE_LIMITS`), else a `reset`.
- **Kept short.** A comment every 25 s keeps proxies from closing it. The core ends it as its token expires (the page opens it again through the relay, which renews the token, and resumes), and at once when the app is revoked, the account's permissions change, it is deleted or signs out. At most 32 streams per account and app: past it, the oldest closes.

## Clients (`@ismou-workspace/app-client`)

`startLiveUpdates` opens the stream through the app's relay, with the client's transport (see [Clients](clients.md)), and refetches the queries each notice touches, gathering a burst into one refetch (250 ms). A client hidden for 5 minutes closes its stream and resumes it once shown again (`Visibility`: the page's tab, the mobile app in front); a failure waits before trying again, longer each time (up to a minute). On the web, `PlatformProvider` starts it once signed in (`live={false}` turns it off); a native client's provider does the same.

What keeps a query fresh is its key: see [Web clients](../conventions/web-clients.md#live-updates).

## Out of reach

Changes made outside Ismou (at Google, on a linked IMAP mailbox) are not reported: they show when the page reads again.
