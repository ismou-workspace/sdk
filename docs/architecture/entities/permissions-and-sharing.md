# Permissions and sharing

## Permissions and consent

Every type permission is an OAuth scope `<type>:<permission>` (`calendar.event:write`). An account always holds every type permission over its own entities: no administrator grants them, consent is the only gate. One consent covers both directions, and the consent screen words them apart:

- as a **consumer**, the app may use the account's entities at that level ("Calendar can edit your events");
- as a **provider**, the core may route operations on the account's entities to the app ("Google can store your events"). **The core calls a provider for an owner only while that owner's consent to the provider holds the operation's permission.** Revoking the app, or the owner never having allowed it, leaves those entities unreachable, for their sharees too. Consents, not refresh tokens: signing out ends tokens, never what an account allowed.

## Sharing

The core keeps the shares (`entity_shares`: type, provider, owner, entity id, account, permissions, granted by, granted at). A share gives one account a set of permissions on an entity and its descendants.

- An account holding `share` on an entity may grant, change or remove shares, but only with permissions it holds itself; the core completes every set with what its permissions build on. Changing or removing a share also needs every permission it holds. The owner holds every permission and can't be shared with, changed or removed; nobody changes their own share.
- A share dialog also shows who reaches an entity through an ancestor without a share of their own (`EntitySharing.inherited`), naming the ancestor only to someone who reaches it. The core climbs `parentId`, 16 levels at most, nearest first; an account already listed directly is left out. Those are changed on the ancestor.
- A share of an ancestor reaches a descendant by name: it gives each permission of the descendant's type it holds whole (with everything that permission builds on). Access to an entity is the union of its own share and the `via` share.
- The core keeps no tree: a share of an ancestor (`via`) counts only once the provider confirms the entity lies within it. Before granting, the core reads the entity at its provider, as its owner within the granter's ancestor share (or its own share when there is none): it exists, and lies within that share. Reading or removing an entity's shares through an ancestor's share checks the same.
- A share belongs to the entity, not to whoever granted it: it outlives the granter's own access (`grantedBy` stays for the record).
- Anyone may remove their own share (leave).
- Stale shares go lazily: a provider answering `410 Gone` says the entity it was asked about no longer exists, and the core drops its shares (consumers see a `404`). A `404` drops nothing: it may only mean "not within the share", or be about something else (a parent, a thumbnail). `@ismou-workspace/app-server` decides between them (see [Operations](operations.md#providers-in-code)); a provider that can't tell (a link to an outside service missing, that service failing) answers `409` or `502`. Deleting an entity through the core drops the shares on it; a deleted account loses the shares granted to it and those on its entities.
- **Levels exist only in web clients**: reader (`read`), writer (every permission but `share`), manager (every permission), unless the type declares its own `levels`. A share matching none shows as custom; the dialog offers only the levels the account holds (`levelPermissions`, `shareLevelOf` in contracts). The core, the types and the providers know permissions only.

## Writable

A provider may say that it, one of its places, or one entity can't be written (`ProviderSummary.writable`, `places`, `Entity.place`). The core then reduces `access.permissions` to `read` on lists, reads and answers to a change, and the provider refuses the write itself with `403`.

## Who checks what

The provider never sees a share, and the core never reads an entity:

| Question                                                            | Answered by          | How                                   |
| ------------------------------------------------------------------- | -------------------- | ------------------------------------- |
| May the consumer app act for the caller at this permission?         | core                 | the caller's token scope              |
| May the caller act on the owner's entity? (owner, or a share `via`) | core, before calling | `entity_shares`                       |
| Does the owner still allow the provider to do this?                 | core                 | the owner's consent to the provider   |
| Does the entity belong to the owner, and lie within the shared one? | provider             | its own data (Google enforces it too) |

The core calls the provider with an RFC 9068 access token it mints for that one call (`typ: at+jwt`, one minute): `aud` the provider, `sub` the **owner**, `act: { sub }` the caller when it isn't the owner (RFC 8693), `client_id` the consumer app, `scope` the one permission, and `within: { type, id }` when access comes from a share. The provider answers for `sub` only, and only for what lies within `within` (the entity itself or a descendant; for a creation, its parent).
