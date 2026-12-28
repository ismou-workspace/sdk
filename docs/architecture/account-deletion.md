# Account deletion

The core drops the shares granted to a deleted account and those on its entities, and with the account its notifications, push subscriptions, sessions and devices. Apps keep data about accounts (entities they store, sessions) that the core never sees. Once an account is deleted, the core tells every enrolled app:

1. The `account-deleted` [security event](enrollment.md#security-events), `sub` being the deleted account.
2. `@ismou-workspace/app-server` signs the account out of the app (its `app_sessions`), then calls the app's `onAccountDeleted` (an option of `createPlatform`) to drop what the account owned.
3. Delivered for sure: the core stores one notice per app (`account_deletion_notices`) and delivers it in the background once the account is gone. A notice the app doesn't acknowledge (down, refusing) stays, is logged, and is delivered again with a growing delay (1 minute, doubling up to 6 hours, checked every 5 minutes and at startup); a revoked app's notices are dropped.

The contacts app deletes their contacts and labels, the calendar their calendars and events, the drive their whole drive with its stored files, the Google bridge its link to their Google account, the bridge to other servers its connections to them.
