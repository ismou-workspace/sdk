# Entity grants

An account's access token lasts minutes and ends with its session. Some work outlives both: an editor saves a document after its last editor closed the page, a previewer draws a file the drive just stored. An **entity grant** is an access token of an app for an account limited to **one entity** and a few permissions of its type, lasting hours (`ENTITY_GRANT.ttlSeconds`, 12 hours).

## Getting one

- **Token exchange** (OAuth 2.0 Token Exchange, RFC 8693), at the core's token endpoint, the app authenticating as always (`private_key_jwt`):

  | Parameter                                    | Value                                                                        |
  | -------------------------------------------- | ---------------------------------------------------------------------------- |
  | `grant_type`                                 | `ENTITY_GRANT.grantType` (`urn:ietf:params:oauth:grant-type:token-exchange`) |
  | `subject_token`                              | an account's access token the app holds (issued to that same app)            |
  | `subject_token_type`, `requested_token_type` | `ENTITY_GRANT.tokenType` (an access token)                                   |
  | `scope`                                      | type permissions of the entity's type, all within the subject token's        |
  | `ismou_entity` (`ENTITY_GRANT.entityParam`)  | the entity and its share, as JSON (`EntityGrantTarget`)                      |

  Native clients get none (`unauthorized_client`): the same grant type with an `audience` asks for a native session's code (see [Native clients](../authentication.md#native-clients)). An app's grant from a native session is a grant like a browser's: the app exchanges it alike. The core checks the subject token (valid, issued to this app, itself no grant), the scope (within it), and that the account reaches the entity with every permission asked **now**, as its owner or through the share `via` names. It answers an access token (`issued_token_type` an access token, `expires_in`, `scope`). Refusals: `invalid_request` for the subject token, `invalid_scope` for the scope, `invalid_target` for the entity.
- **A server action**: the core makes one for the handling app it calls (see [Actions and handlers](actions-and-handlers.md)).

In code: `platform.entityGrants.exchange(session, target, permissions)` (`@ismou-workspace/app-server`) renews the session's access token first when it is about to expire, and answers `{ accessToken, expiresAt }`; a refusal is a `403`, a session gone a `401`.

## Using one

The app calls the entities broker with it like with any account token (`platform.core.withToken(accessToken, path, init)`): nothing renews it, a `401` means it ended. The core accepts it only:

- on the calls about its entity: read, update, delete, its operations, its actions; never a list, a creation, a move, shares, nor any other route of the core (`403`);
- through its own share (`via` sent or not, it is the grant's);
- within its scope, and as far as the account reaches the entity at each call: a share removed since, or an owner's consent to the provider withdrawn, stops it like any call.

## How long it lasts

It is an opaque access token of the core's authorization server, with an OIDC grant of its own, bound to the account, the app, its scope and the entity (kept with the token). So:

- **signing out leaves it be**: the end of a session revokes that session's grant, not this one;
- **revoking the app ends it**, as every token issued to the app; so does a change of the account's permissions, or its deletion;
- **it rests on a consent**: the account's own (an exchange), or the owner's (a server action); the core checks at each call that this consent to the app still holds the grant's scope, and refuses it (`401`) once it doesn't.
