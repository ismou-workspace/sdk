# Notifications

Apps have the core tell an account something; the core keeps it, shows it on open pages and pushes it to the account's browsers (Web Push) as far as the account asks.

## Posting

`POST /api/notifications` (`NotificationInput`), by an app as itself, answered `202`. In `app-server`: `platform.notifications.send(input)` answers `sent`, `gone` (the account is gone, left the app, or can't read `entity`) or `failed` (worth another try), and never throws.

| Field       |                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `accountId` | who is told                                                                                                         |
| `level`     | `important` or `normal`                                                                                             |
| `messages`  | `{ en: { title, body }, fr? }`: the core picks the account's language                                               |
| `path`      | where it leads, in the app (its home when left out)                                                                 |
| `tag`       | posted again with the same tag, it replaces the first; `platform.notifications.clear(accountId, tag)` takes it back |
| `entity`    | what it is about: the core answers `404` when the account can't read it                                             |

An app posts 60 a minute to one account at most. A notification is kept 30 days.

## Receiving

An open page hears the `notification` event of the [stream of changes](live-updates.md) (`NotificationNotice`): the core's own pages all of them, an app's page its app's only. `PlatformProvider` shows it above the bar.

The account's level (`AccountPreferences.notifications`) is `important`, `all` or `none`: what reaches its devices. Everything is kept and listed whatever the level.
