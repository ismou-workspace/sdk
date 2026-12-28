# The envelope

Every entity travels as an **envelope** the core understands, around **data** it never reads (`Entity`, `packages/contracts/src/entities.ts`):

```
{ type, providerId, ownerId, id, parent: { type, id } | null, url, createdAt, updatedAt,
  data, place, access: { permissions, via } }
```

- `providerId`: the app storing it; `ownerId`: the account it belongs to; `id`: the provider's own, any text (a bridge keeps its source's ids). An entity is named by `type`, `providerId`, `ownerId` and `id` (`EntityRef`).
- `url`: where the provider's web client shows it ("Open in Google"), or `null`. `createdAt`, `updatedAt`: ISO instants, `null` when the source has none.
- `access`: what the calling account holds on it, added by the core: every permission of the type for its owner; otherwise the permissions of the share it reaches it through, `via` naming the shared entity (itself or an ancestor). The client sends `via` back on every operation on that entity.
- `place`: the source of the provider the entity is in, when it has several (`ProviderPlace`), else `null`.
- **Read-only.** A provider may only read for an account, and so may one of its places or one entity (`writable`): the core then cuts `access.permissions` down to `read`.
