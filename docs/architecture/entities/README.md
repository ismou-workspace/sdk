# Entities

No app knows another app, and the core knows no entity. Apps bring **entity types** (what a contact, a calendar, an event, a drive item is), store **entities** as **providers**, and use each other's entities as **consumers**; the core only routes operations between them, checks access and keeps the **shares**. Nothing is copied: every entity is read and changed in the app providing it.

```
 browser ──▶ app server ──relay (/api/core/*)──▶ core ──provider token──▶ provider app
  (cookie)    (session token added)               ├─ entity types (merged from manifests)
                                                  ├─ access: consents + shares
                                                  └─ routing to every provider of a type
```

## In this folder

- [Entity types](entity-types.md): the definitions apps bring, versions, permissions, operations.
- [The envelope](envelope.md): what every entity looks like on the wire.
- [Permissions and sharing](permissions-and-sharing.md): consent, shares, who checks what.
- [Views](views.md): how a type's entities look, as data.
- [Tools](tools.md): what Artemis can do with a type.
- [Operations](operations.md): the core API, lists, providers in code, what each app provides.
- [Actions and handlers](actions-and-handlers.md): kinds and actions of a type, the apps supporting kinds (their icons and templates) and handling actions (an editor, a previewer), `page` and `server` actions.
- [Entity grants](entity-grants.md): an app's token limited to one entity, for work outliving the account's session (token exchange).
