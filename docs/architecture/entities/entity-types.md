# Entity types

An entity type is a versioned JSON document (`EntityTypeDefinition`, `packages/contracts/src/entity-types.ts`), written once in a **type package** that every app using the type depends on: `@ismou-workspace/contacts-contracts` (`contacts.contact`), `@ismou-workspace/calendar-contracts` (`calendar.calendar`, `calendar.event`), `@ismou-workspace/drive-contracts` (`drive.item`). A type package holds the zod schemas of the entity's data and inputs, the definition generated from them, its translations and helpers (expanding a series of events, for instance). The core never imports one.

```json
{
  "id": "calendar.event",
  "version": 1,
  "parent": "calendar.calendar",
  "titleFields": ["title"],
  "schema": { "…": "JSON Schema of the data, generated from zod" },
  "permissions": { "read": null, "write": "read", "share": "read" },
  "operations": {
    "list": "read",
    "read": "read",
    "create": "write",
    "update": "write",
    "delete": "write",
    "delete-occurrence": "write"
  },
  "view": {
    "shape": "event",
    "title": { "field": "title" },
    "start": { "field": "start" },
    "end": { "field": "end" }
  },
  "tools": {
    "schedule": {
      "description": "…",
      "input": { "…": "…" },
      "permission": "write",
      "target": "parent",
      "effect": "change"
    }
  },
  "searchable": true,
  "lostInMove": [{ "field": "guests", "message": "noGuests" }],
  "messages": {
    "en": {
      "name": "Event",
      "plural": "Events",
      "permissions": { "read": { "label": "See events", "description": "…" }, "…": {} },
      "operations": { "delete-occurrence": "Delete one occurrence" }
    },
    "fr": { "…": "…" }
  }
}
```

- **Id**: `<namespace>.<name>`, lowercase (`calendar.event`). The namespace is also where the providing apps report their activity (`calendar:event-created`).
- **Permissions** form a tree rooted at `read`: each names the permission it builds on (`null` for `read` only). `read` and `share` are required in every type; the type chooses what `share` builds on (`"share": "read"`: any reader may reshare). Holding a permission is holding everything it builds on.
- **Operations** each need one permission. `list` and `read` are required and need `read`; `create`, `update` and `delete` are the standard writes; anything else is the type's own operation (`delete-occurrence`, a contact's `photo`, a drive item's `content`). Sharing is not an operation: the core does it, under the `share` permission.
- **View**: how its entities look, as data (see [Views](views.md)).
- **Tools**: what Artemis can do with it (see [Tools](tools.md)).
- **Search**: `searchable: true` says every provider's `list` takes `search` and `limit` (see [Search](../search-and-commands.md)). `listParams` is the JSON Schema of what `list` takes besides those and `within`.
- **Parent**: an entity may live in a parent of the declared type (an event in a calendar, a drive item in a folder of the same type). A parent always belongs to the same provider and the same owner. Permissions inherit **by name** from a parent to its children: a share of a calendar with `write` lets its events be written.
- **Schema** documents the data (the admin reviews it); the core never validates data. Consumers validate what they receive with the type package's zod schemas, and leave out (and log) what is off contract.
- **Files**: a type whose entities may be files says so (`file`: the `operation` answering a file's content, and the data fields holding its name, content type and size: `nameField`, `contentTypeField`, `sizeField`). An entity is a file when its `contentTypeField` holds a string (a folder of the same type holds `null`): `entityFileOf` reads it. Consumers that know no type (an assistant) read files through it. `drive.item` declares it.
- **Titles**: `titleFields` name the data fields that title an entity, joined by spaces (`entityTitleOf`).
- **Messages**: the type's name, its permissions (label and description, shown on the consent screen and in share dialogs), its operations, tools, `texts` (what views and `lostInMove` say), input `fields` and `levels`, in English at least.
- **Share levels**: a type the three computed ones don't fit declares `levels` (`{ id, permissions }`, weakest first, each with what its permissions build on), and names them in its messages.
- **Moving between providers**: `lostInMove` lists the data fields a move loses when they hold something, each with the text saying so: the client says it before it moves (`describeSourceMove` of `app-client`).
- **Versions** are integers. A new version only adds (a permission, an operation, an optional field, a translation); anything breaking is a new type id. The core keeps, for each id, the definition of the highest version declared by an enrolled app; the same version declared with different contents is refused at enrollment.
- The core validates each definition when it receives it: one root `read`, `share` present, no cycle, every operation on a declared permission, `list` and `read` on `read`, a parent that is a declared type.
