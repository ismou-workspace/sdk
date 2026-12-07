# Platform protocol

How apps and the core trust each other (see `docs/architecture/enrollment.md`, `authentication.md` and `entities/`). Binding for every app, the Google bridge included.

- **No secret crosses the network.** An app authenticates with its own key (`private_key_jwt`, ES256), generated on its first start and kept in its database (`app_keys`); only the public key leaves it, in its manifest. Never add a shared secret, an API key or HTTP Basic between servers.
- **An app's address** is its URL: an origin, maybe followed by the base path it lives under (`https://example.com/apps/drive`, where the core runs the apps of its marketplace). Every address on an app is `appEndpoint(appUrl, path)`; nothing assumes an app sits at the root of its origin.
- **An app's identity** is its manifest id: its OAuth `client_id`, its cookies' owner, its activity's `appId`, its files' owner. It never changes; enrolling the same id again replaces the app in place.
- **The manifest** is declared in code (`AppManifestDeclaration`: id, name, description, permissions, types, and `kinds`, `handles` and `listed` for an app supporting and handling other apps' entities); `@ismou-workspace/app-server` completes it (`url`, `provides` from the providers, `jwks`). The core trusts a manifest only once an administrator pasted it and it matched the live one; a manifest asking for more waits for an administrator.
- **Calls between servers:**

  | From → to                  | Authenticated with                                                                                                                                                                               |
  | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | app → core, as itself      | its `client_credentials` access token (storage, activity, its manifest, a provider's `server` actions on its own entities)                                                                       |
  | app → core, for an account | the account's access token (the relay: entities, entity types, directory, launcher), or an entity grant (that one entity's calls only)                                                           |
  | app → core, token exchange | an account's access token the app holds, exchanged for an entity grant (RFC 8693, `private_key_jwt` as every token request)                                                                      |
  | core → app                 | a JWT the core signs (`jose`), checked against the core's JWKS: security events (`secevent+jwt`), provider calls (`at+jwt`), `server` actions (`HANDLER_TOKEN_TYPE`), back-channel logout tokens |
  | native client → core       | the account's access token, issued to a public client (see [Native clients](../architecture/authentication.md#native-clients)): entities, entity types, directory                                |
  | native client → app        | an app token: a JWT the core signs for that app (`APP_TOKEN`), exchanged for the account's access token (RFC 8693), for the apps its manifest lists                                              |
  | app → app                  | never: a page action is the browser going to the handling app's handle page; a `server` action goes through the core                                                                             |

- **Tokens stay with their audience.** An access token goes back to the server that issued it, never to another app; the core mints a token per provider call and per `server` action, and gives a handling app an entity grant of its own, never the caller's token. Paths authenticated by tokens rather than cookies (`csrfExemptPrefixes`), and requests carrying a Bearer token, are the only exemptions from CSRF protection.
- **Consent is the account's.** An app receives `requested ∩ manifest ∩ account`, once the account consented; the core asks again only for what was never allowed (`app_consents`).
- **Entities** go through the core, for every app alike, its own included: a web client lists, reads and changes entities through the relay only, and an app's server serves its entities as a provider only (no second set of routes for its own web client). What isn't an entity (the contacts app's labels) is the app's own API. Apps keep no copy of other apps' entities and no share.
- **The manifest** declares the entity types the app uses or provides (from their type packages) and, by type, the operations it implements; its type permissions must name declared types.
- **A bridge to an outside service** keeps no copy of that service's data: it keeps only what it needs to reach it (its tokens per account) and translates on every request (`*.mapper.ts`). Outside pictures are never shown (an avatar is never an outside URL).
