# Actions and handlers

A type may let other apps **support** kinds of its entities and **handle** what is done with them: an editor opens a drive's documents, a previewer draws a picture of them, and both give the drive the icons of the kinds they know and the blank files new ones start from. The drive knows no editor and the editor knows no drive: the type names the kinds and the actions, apps declare which they support and handle, and the core puts them in touch.

## In the type

A type declares its **kinds** (the sorts of entities apps handle apart: a drive item is a `document`, a `spreadsheet`...; the type package says how an entity's kind is known, `driveItemKind`) and its **actions**, each with the permission it needs and where it runs (`EntityTypeDefinition`, `packages/contracts/src/entity-types.ts`):

```json
{
  "kinds": ["document", "spreadsheet", "presentation"],
  "actions": {
    "open": { "permission": "read", "target": "page" },
    "preview": { "permission": "read", "target": "server" }
  },
  "messages": {
    "en": { "kinds": { "document": "Document" }, "actions": { "open": "Open with {app}" } }
  }
}
```

- A **`page`** action runs in the handling app's web client: other apps send the browser to its handle page.
- A **`server`** action runs on the handling app's server: the core calls it and passes its answer on.
- An action's label names the handling app with `{app}` ("Open with Office"; `actionLabel`); one without names what it does alone.

Creating an entity of a kind is no action: it is the provider's own job (the drive asks for a name and creates the file from a supporting app's template, see [Templates](#templates)).

## In the manifest

An app declares, by type, the **kinds it supports** (`kinds`, `SupportedKind`): each with its icon and, optionally, the blank **template** new entities of the kind start from, both paths from the app's root. It then declares the actions it **handles**, by type then by action: the names of the kinds it takes, among those it supports (`handles`; their icons come from `kinds`). It must request the type permission each action needs (`<type>:<permission>`); its kinds must be kinds of the type, each supported once, and its handlers must name actions of the type and supported kinds (`manifestProblems`). An app with no page of its own to open says `listed: false`: it waits under the app switcher's "Show more".

```json
{
  "id": "office",
  "listed": false,
  "permissions": ["account:read", "drive.item:read", "drive.item:write"],
  "kinds": {
    "drive.item": [
      {
        "kind": "document",
        "icon": "/icons/document.svg",
        "template": "/templates/document.docx"
      },
      { "kind": "pdf", "icon": "/icons/pdf.svg" }
    ]
  },
  "handles": {
    "drive.item": { "open": ["document", "pdf"], "preview": ["document"] }
  }
}
```

Supporting more (a kind, or a template for a kind that had none) and handling more (a kind, an action, a type) wait for an administrator like any wider trust (see [Enrollment](../enrollment.md)). Another icon or another template path for a kind already supported, or being listed or not, applies at once: the app serves both at its own address and could change what they hold anyway.

## Finding kinds and handlers

Both answer through the relay (under `/api/entity-types`), to an app's token or the core's browser session, for a known type (`404` otherwise), in the apps' order:

- `GET /api/entity-types/:type/kinds` (`CORE_API_PATHS.entityKinds`) → `EntityKindList`: every enrolled app's supported kinds of the type: the app, the kind, its icon (absolute) and whether it has a template (`hasTemplate`). Kinds the type no longer has (an app declaring an older version) are left out. A consumer shows an entity with the icon of the first app supporting its kind, and offers to create one of each kind with a template.
- `GET /api/entity-types/:type/handlers` (`CORE_API_PATHS.entityHandlers`) → `EntityHandlerList`: every enrolled app's handlers of the type: the app, the action, the kind, the kind's icon (absolute, from the app's `kinds`) and the handle page (absolute, its query to add). A consumer offers an action on an entity when an app handles its kind and the account holds the action's permission on it.

## Templates

`GET /api/entity-types/:type/kinds/:appId/:kind/template?locale=` (`CORE_API_PATHS.entityKindTemplate`, same authentication) answers the template of a kind an app supports: the core fetches `<app url><template path>` from the app, server to server (`?locale=` passed on when given: an app may serve one per language; another value is a `400`), following no redirect, within 30 seconds and 50 MB (`MAX_ENTITY_BODY_BYTES`), and passes the bytes on with:

- the app's `content-type` (`application/octet-stream` when it says none);
- `Content-Disposition: attachment; filename="<last segment of the template path>"`: the consumer takes the new entity's extension from it (`document.docx`);
- `X-Content-Type-Options: nosniff` and a sandboxing `Content-Security-Policy`: a template is a file to store, never a page;
- `Cache-Control: private, max-age=300`.

It is a `404` when the app is not enrolled, doesn't support the kind or has no template of it; a `502` when the app fails to serve it (an error, a redirect, too large, too slow). The template path is public on the app, like its icons: no token goes with the request. The consumer then creates the entity from those bytes like any other (the drive uploads them as a new file in the folder).

## Page actions

The browser goes to `<handle page>?<query>` (`APP_PROTOCOL_PATHS.handle`, `formatHandleQuery`): the entity (provider, owner, id), the share it is reached through (`via`) and its kind. The handling app's web client reads it back (`parseHandleQuery`), signs the account in if needed, and reaches the entity through the core like any consumer, with its own session. Work that must outlive the session (saving a document after its last editor left) takes an [entity grant](entity-grants.md).

## Server actions

`POST /api/entities/:type/:providerId/:ownerId/:entityId/actions/:action?kind=&app=` (`CORE_API_PATHS.entityAction`), from:

- a **consumer app for its account**: the account's token (or an entity grant of that entity), whose scope holds the action's permission; `via` as for any call;
- the entity's **provider as itself**: its `client_credentials` token, for the owner (the drive previewing a file it stores). The path's provider must be the caller.

The core then:

1. checks the action exists with target `server`, the caller reaches the entity with the action's permission (a provider: its owner does), and the owner's consent to the provider holds it;
2. picks the handling app: `app` if given, else the first, in the apps' order, handling the action for that `kind` (`404` when none);
3. checks the **owner's consent to the handling app** holds the action's permission (`409` otherwise): an app the owner never allowed never sees the owner's entities;
4. makes an [entity grant](entity-grants.md) for the handling app: for the account (the owner, for a provider), the action's permission, that entity and its `via`, resting on the owner's consent;
5. posts `HandledActionCall` (`{ entity, kind, grant: { accessToken, expiresAt } }`) to the handling app's `APP_PROTOCOL_PATHS.handledAction`, with a JWT it signs for that call (`typ: HANDLER_TOKEN_TYPE`, `aud` the handling app, `sub` the account, `client_id` the caller, one minute);
6. passes the answer on: its status, `content-type` and `content-length`, under `nosniff`, sandboxed unless JSON. The handling app's refusals (400, 403, 404, 409, 413, 415, 422) are relayed; anything else is a `502`.

The handling app reaches the entity with the grant only: it reads the file's content as any consumer would, and nothing else.

## In code

`@ismou-workspace/app-server` serves a handling app's server actions from `createPlatform({ handlers })`, by type then by action: `(call: HandledAction, request) => Promise<Response>`, `call` being the `HandledActionCall` with the asking app (`callerAppId`). The platform verifies the core's token and the call (its type, a kind the manifest handles the action for), and refuses to start when the handlers and the manifest's `server` actions disagree. The handler reaches the entity with `platform.core.withToken(call.grant.accessToken, path)`; a provider asks for an action as itself with `platform.core.asApp(path, { method: 'POST' })`. The app serves its icons and templates itself, at the paths its manifest declares.
