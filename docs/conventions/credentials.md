# Credentials

How an app keeps what lets it reach an outside service: an API key (Artemis's Anthropic key), an OAuth client's secret (the Google bridge's), a shared secret (Office's Document Server), the tokens an OAuth flow gives (the bridge's links to Google). The platform's own trust (an app's signing key, the core's sessions) is no such credential: see [Platform protocol](platform-protocol.md).

## Where they live

- **In the app's database**, never in a file the app reads while it runs: a table per service, written by the app only. Administrators of the platform's apps (`admin:apps:write`) set them in the core's [Settings](../architecture/settings.md), in the app's `administration` settings; tokens come from the flow that made them. Each row records who set it last (`updatedBy`: an account id, or `environment`) and when (`updatedAt`).
- **Sealed**: every secret column holds what `createSecretBox(key).seal(secret)` (`@ismou-workspace/server-kit`) returns, AES-256-GCM, never the secret itself. The repository seals what it writes and opens what it reads: services, routes and DTOs only ever see the secret or nothing. What isn't secret (a client ID, an address) stays in the clear, searchable.
- **The key is not in the database**: `loadSecretKey` gives the app's key, `SECRET_KEY` when the deployment sets it (`secretKeyVariable`, 32 bytes in base64url), otherwise the file beside the database (`<DATABASE_PATH>.key`), written at the first start, readable by its owner only. A copy of the database alone (a backup, a dump, a file sent for support) reveals no secret. Back the key up with the database, or keep it in the deployment's secret store as `SECRET_KEY`: without it, the secrets are lost.
- **Wiring**: `main.ts` makes the box as it opens the database (`createSecretBox(loadSecretKey({ databasePath, key: config.secretKey }))`) and gives it to the composition root (`secrets`), which gives it to the repositories that keep secrets. Tests give one of their own, keyed for the process.
- **A value the key can't open** (another key, altered) counts as not set: the app works as without it, and administrators set it again. Nothing crashes, nothing is guessed.

## What people see

- **A secret never comes back** once saved: not in a response, a log, an error or a URL. Administrators see its last 4 characters (a hint, `…3456`) and when it was set.
- **Saving keeps it**: a form that changes a setting's other fields without giving its secret keeps the saved one; giving one replaces it. Removing the setting deletes the row (and what depended on it: links made with a client).
- `GET` on the app's capabilities says what works without saying how: the web client offers only that.

## Configured once by the deployment

An app may take environment variables naming a service (`ANTHROPIC_API_KEY`, `ONLYOFFICE_JWT_SECRET`): at its start, each one sets that service **if it is not set yet** (`seed`, `updatedBy: environment`), sealed like any other. A deployment is thus configured once; administrators change it afterwards, and the variables never overwrite what they set. Variables are read at the start only, never kept elsewhere.

## An earlier version's secrets

An app whose released versions kept secrets in the clear seals them at its start (`box.isSealed` tells them apart), before anything reads them, once: from then on, the table holds sealed values only.
