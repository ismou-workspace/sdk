# Account data

What an app keeps for an account, as the core asks it: how much, a copy of it, and emptying its trash. An app declares what it answers with `createPlatform({ accountData })`, which the manifest then says (`accountData: ['usage', 'export', 'trash']`).

| Call                             | Answer                                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /api/platform/usage`        | `{ bytes, trashBytes }`: what the account owns there, its trash included in `bytes` |
| `GET /api/platform/export`       | a tar (POSIX pax) of files in standard formats, under the app's folder              |
| `POST /api/platform/trash/empty` | `{ items, bytes }`: what was deleted for good                                       |

Each call carries a JWT the core signs for it (`typ: ismou-account-data+jwt`, one minute), whose `sub` is the account and `scope` the one kind of call. Answers are `no-store`.

```ts
accountData: {
  usage: (accountId) => store.usageOf(accountId),
  async *export(accountId) { yield { path: 'events.ics', size, data } },
  emptyTrash: (accountId) => store.emptyTrash(accountId),
}
```

An app that keeps no trash of its own answers zeros. The core adds its own files to usage and export, makes the archive one account downloads, and empties every app's trash at once. Backups are the core's alone: see its documentation.
