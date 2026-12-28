# Settings

Every setting of Ismou is in one place: the core's Settings page. The core draws it and knows no app: each app **describes** its settings when the core asks, and **applies** what people change. Apps have no settings page of their own, except for what only their own client can read (see [What the core can't show](#what-the-core-cant-show)).

## Principles

0. **The new design system leads.** The protocol exists to feed its components, so each piece below is one of them, by its name, with its rules. When the two disagree, the protocol changes. Nothing is kept for the sake of one app's look.
1. **The app describes, the core draws.** An app answers data (blocks, fields, actions), never HTML, colours or sizes. Settings of every app look the same, and a redesign touches the core only.
2. **The app keeps its settings.** Values live in the app's database, as today. The core stores none, caches none, and logs none.
3. **The app decides.** It checks every value and every action itself. What the core checks first (a length, a required field) only saves a trip.
4. **A page is asked for each time.** Settings follow the data (a mailbox added, a domain broken), so their content is not in the manifest: the manifest only says the app has some.
5. **Few pieces, combined freely.** Fields, blocks and actions nest in one another, and mean the same everywhere. A screen nobody thought of is a new arrangement, not a new piece.
6. **Always a way out.** The vocabulary grows without breaking the apps, and what it can't say yet, an app can [draw itself](#growing).

```
 browser                    core                                         app
 Settings page ── session ─▶ /api/settings/…  ── JWT signed by the core ─▶ /api/platform/settings/…
               ◀── page ───  checks who asks, ◀───────── page (data) ────  reads its own database
                             passes it on
```

The app already trusts such calls: they work as provider calls and `server` actions do (see [Platform protocol](../conventions/platform-protocol.md)).

## Two scopes

| Scope            | Whose                                       | Who may                                                         | Examples                                        |
| ---------------- | ------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------- |
| `account`        | One person's                                | The signed-in account, once it consented to the app             | Remote pictures, what Artemis remembers         |
| `administration` | The whole instance's, the same for everyone | Accounts administering the platform's apps (`admin:apps:write`) | Mail server, Artemis's providers, Google client |

They are never mixed on a page. An account that never allowed an app sees its card, with a button to open it, and the app is not asked anything.

## Who may ask

| Target                                   | Condition                                                                                                                                                                                   | Otherwise                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Any scope of an app                      | The app is enrolled, not removed, and its approved manifest declares the scope                                                                                                              | `404`                                                        |
| `account` of an app                      | The account consented to the app                                                                                                                                                            | `403`; the list says `not-allowed`, and the app is not asked |
| `administration` of an app or of Artemis | `admin:apps:write`                                                                                                                                                                          | `403`, and left out of the list                              |
| `account` of `core` and `artemis`        | Signed in                                                                                                                                                                                   | `401`                                                        |
| `administration` of `core`               | Per page: `people` reads with `admin:accounts:read` and writes with `admin:accounts:write`; `apps` and `app` with `admin:apps:read` and `:write`; `backup` with `admin:apps:write` for both | `403`; the page's entries are left out of the overview       |

A page shown without its write permission has its fields disabled, with the reason, and no actions.

`core` and `artemis` answer under these ids with the same format and the handler apps use.

## In the manifest

```json
{
  "id": "mail",
  "tint": "blue",
  "settings": { "scopes": ["account", "administration"], "place": "apps" }
}
```

- `tint`: the app's light, one of the design system's six pastels (`coral`, `peach`, `butter`, `mint`, `blue`, `lilac`). It isn't only for settings: every page the core draws for the app takes it, and its card too. Pink is Artemis's alone, given by the core.
- `scopes`: at least one. An app with no settings leaves `settings` out.
- `place`: where the account's settings show, `apps` (the default) or `sources` (a bridge to an outside service: Google; such an app says `listed: false`). Administration always shows under the instance's settings.

Declaring settings, or one more scope, **waits for an administrator** like any wider trust (see [Enrollment](enrollment.md)): the app gets to ask people for things, passwords included, inside the core's own page. For the same reason, the core always names the app above what it describes.

## Calls

### Core → app

Under `/api/platform/settings`, called by the core only, each with a JWT it signs for that call: `typ: ismou-settings+jwt`, `aud` the app, `sub` the account, `scope` the settings' scope, `administrator` when the account administers the platform's apps, one minute. The app takes the account and the scope from the token, never from the path or the body. A token of one scope opens nothing of the other.

| Call                                        | Body                         | Answer                                        |
| ------------------------------------------- | ---------------------------- | --------------------------------------------- |
| `GET /:scope`                               |                              | `SettingsOverview`                            |
| `GET /:scope/pages/:page`                   |                              | `SettingsPage`                                |
| `PATCH /:scope/pages/:page`                 | `{ in?, values, revision? }` | `SettingsPage`, as it is now                  |
| `GET /:scope/pages/:page/lists/:list`       |                              | More items: `?query=`, `?filter=`, `?cursor=` |
| `PUT /:scope/pages/:page/lists/:list/order` | `{ items }`                  | `SettingsPage`: the items' new order          |
| `GET /:scope/pages/:page/options/:field`    |                              | Options found: `?query=`                      |
| `POST /:scope/actions/:action`              | `{ in?, pick?, input }`      | `SettingsResult`, or a file for a download    |

- Names in paths are lowercase kebab-case. Every app has a `main` page in each scope it declares.
- `?of=` names what a page is about (a mailbox, a domain), and goes with every call from that page. `in` names an item of a list on it: `{ "list": "providers", "item": "mistral" }`. Both are opaque ids the app gave. **The app checks they belong to the account**, every time.
- Each call carries `?locale=`: the app answers its texts already translated, in English when it lacks the language.
- Each call carries `?vocabulary=`: the version of the pieces the core can draw (see [Growing](#growing)).
- An action with files is sent as `multipart/form-data`, up to the platform's body limit.

### Browser → core

The same paths under `/api/settings/:appId`, with the core's browser session and its CSRF protection, and one more:

- `GET /api/settings`: every app with settings this account may see, in the apps' order, with its name, icon and overview. Apps are asked at the same time, 3 seconds each. One that doesn't answer is listed as unreachable and never holds the others back.

### Limits

- A call to an app has 10 seconds (`SETTINGS_REQUEST_TIMEOUT_MS`), 3 for its overview, and 120 when it carries files or downloads one.
- An answer is checked against the contract and holds 2 MB at most.
- Of the browser's query only `query`, `filter`, `cursor` and `of` go on; the core sets `locale` (the account's) and `vocabulary`. Redirects are refused.
- A download is passed on as an attachment, served inert. `path`, `open` and image paths are resolved on the app before they reach the browser; one that leaves it makes the answer invalid. A `url` must be `https:` or `mailto:`.

## The overview

What the app's card says, and what search finds.

```json
{
  "summary": "5 mailboxes, 3 domains",
  "attention": { "tone": "warning", "label": "To review" },
  "entries": [
    { "label": "Remote pictures", "page": "main", "field": "remote-images" },
    { "label": "garden.example", "keywords": ["domain", "DNS"], "page": "domain", "of": "d_82" }
  ]
}
```

This is the `SettingsCard`: the app in its light, then one line. `summary` says how things stand, not what the app is. `attention` is left out when all is well. `entries` holds at most 500; the core searches them itself, without asking the app at each key.

## The format

A page is JSON: a tree of **blocks**, which hold **fields** and offer **actions**. Its schema is the contracts' (zod), so an app's server is typed and both sides check the same thing.

```
page ─ blocks ─┬─ section ─── fields, or more blocks
               ├─ list ────── items ─┬─ fields
               │                     └─ actions
               ├─ notice, records, steps, meter, table, text, views, more
               └─ custom ──── a page of the app, framed
actions ─ confirm, password, form ── fields again ── next step
```

**A field is the same everywhere**: in a section, on an item of a list, in an action's form. So is an action. That is what makes the pieces combine.

A page has a `title`, its `blocks`, and maybe `description`, `actions` (at its head), `revision` (sent back with a change; the app answers `409` if someone else changed the page meanwhile) and `refreshAfter` (seconds, 5 at least: read me again while something settles). Otherwise the core reads a page when it opens, when the window gets the focus back, and after each change.

### Fields

Each has a `kind`, an `id`, a `label`, a `value`, and maybe `hint`, `placeholder`, `required`, `disabled` (the reason, shown), `status` and `when` (see [Shared by all](#shared-by-all)).

| Kind      | Holds                                  | Has                                                                                     |
| --------- | -------------------------------------- | --------------------------------------------------------------------------------------- |
| `toggle`  | On or off                              |                                                                                         |
| `choice`  | One among several                      | `options`                                                                               |
| `choices` | Several among several                  | `options`, `min`, `max`                                                                 |
| `text`    | Something written                      | `format` (`plain`, `email`, `url`, `host`, `code`), `lines`, `minLength`, `maxLength`   |
| `number`  | A number                               | `min`, `max`, `step`, `approximate`, `unit` (`bytes`, `percent`, `currency`, or a word) |
| `date`    | A day, a time, or both                 | `precision`                                                                             |
| `texts`   | A set of short texts (blocked senders) | `format`, `max`                                                                         |
| `secret`  | A password or a key, only written      | `set`, `lastCharacters`. Never the secret                                               |
| `file`    | A file to send (forms only)            | `accept`, `maxBytes`                                                                    |
| `color`   | One of the six pastels                 |                                                                                         |
| `account` | Someone of the directory               | `multiple`                                                                              |
| `entity`  | An entity of a type (a calendar)       | `type`, `multiple`                                                                      |
| `app`     | One of the apps (where mail is sent)   | `from` (`provides` a type, or `handles` a type, action and kind), `options`             |
| `info`    | Something to read                      | `copyable`                                                                              |

The core draws `account` and `entity` with the platform's own pickers. It offers only what the signed-in account can already reach, and passes on ids.

The core fills an `app` field's choices before the answer leaves: the account's writable providers of the type it consented to, or the apps handling the action on the kind, followed by the field's own `options` (for `provides`, the app's own provider comes first, as "On your server"). With one choice or none for `provides`, the field is dropped. A `PATCH` naming a value the core wouldn't list is a `422`.

**Options** have a `value` and a `label`, and maybe a `hint` (a price), `media` (a logo), `group` (their provider) and `disabled` (the reason). When there are too many to send, `search: true` makes the core ask as the person types.

**Saving.** On a page or an item, a field saves as it changes: the core sends only what changed, and the app answers the whole page as it now is. So choices may depend on one another: pick another model, and the levels it offers come back with it. An app takes a `PATCH` whole or not at all. There is no Save button on a page. Fields that make sense only as a set (a relay's address, port and password) go in an action's form, where nothing leaves before the person confirms.

### Blocks

| Block     | Is                                         | Has                                                                                           |
| --------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `section` | Things that go together                    | `title`, `note`, `fields` or `blocks`, `actions`                                              |
| `list`    | Things of the same sort, each on its row   | `title`, `items`, `actions` (add), `empty`, `search`, `filters`, `reorder`, `cursor`          |
| `notice`  | A situation that lasts, on top of the page | `tone`, `title`, `text`, one `action`. It goes when the matter is settled, not when closed    |
| `records` | Values to carry to someone else (DNS)      | Each: its purpose, a `status`, its `parts` (a name and a value, copied one by one). `copyAll` |
| `steps`   | What happens in order, by itself           | Each: a label, and whether it is done, running, to come or failed                             |
| `meter`   | How much, out of how much                  | `label`, `value`, `max`, `text`                                                               |
| `table`   | Numbers to compare, nothing else           | `columns`, `rows`                                                                             |
| `text`    | A few words, or a block to copy            | `text`, `format` (`plain`, `code`)                                                            |
| `views`   | Two to four ways to see the same thing     | Each: a label and its `blocks`                                                                |
| `more`    | What few people need, folded               | `label`, which names what is inside (never "Advanced"), and `blocks`. Never one in another    |
| `custom`  | What the pieces can't say                  | See [Growing](#growing)                                                                       |

**An item of a list** has an `id`, a `title`, and maybe `description`, `media`, `status`, one `field` (a toggle, a choice), `actions`, `to` (where it leads) and `details` (blocks on a page of its own). A row answers to one gesture, so an item has one field at most: the rest goes in its `details`.

### Actions

An action has an `id`, a `label`, and maybe:

| Part       | Does                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `icon`     | A name from the platform's list                                                                                                                                                 |
| `tone`     | `danger` for what destroys                                                                                                                                                      |
| `disabled` | The reason it can't be done now, shown                                                                                                                                          |
| `confirm`  | A title that is the question, a text, a label that is the answer (never "OK"). Only for what can't be undone: the rest answers `undo`                                           |
| `password` | The core asks for the account's Ismou password and checks it **itself**. The app never sees it. For what can't be undone. Set by the declaration of the action, never by a page |
| `pick`     | Choices to start from (a catalogue): each has an `id`, a title, a description, `media`, and **its own `form`**. The call says which: `{ pick, input }`                          |
| `form`     | `title`, `text`, `blocks` (sections and fields, or a notice), `submit` (the button's word), `actions` (beside it: "Test the connection")                                        |
| `to`       | It only leads somewhere: a page of these settings (`page`, `of`), a path of the app (`path`), or a web address (`url`, marked as leaving Ismou)                                 |
| `download` | Its answer is a file, passed on as an attachment                                                                                                                                |

It answers a `SettingsResult`, any of:

| Field     | Does                                                                                                                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `message` | Says it worked, in a few words                                                                                                                                                                            |
| `undo`    | An action offered with the message, for a few seconds                                                                                                                                                     |
| `reveal`  | Something shown once, to copy now (a token just made), maybe with `actions` beside "Copy"                                                                                                                 |
| `form`    | The form again, as the app now wants it: the next step, servers found, a test's outcome. Its submit goes to the action that opened the first one (same `in` and `pick`). The app keeps nothing in between |
| `goTo`    | Another page of these settings (the mailbox just added)                                                                                                                                                   |
| `open`    | A path **of the app**, where the browser goes (signing in at Google). The app comes back to Settings itself                                                                                               |

**A later step with other fields** is declared so: `actions: { link: { step, run } }`. Input is checked against the form the page offers, so a field it lacks is refused and its `required` ones are wanted. `step(call)` gives the form a call submits when it is a later one (the same the app answered, built again), else nothing; the input is then checked against that form only, as strictly. It reads a call not checked yet, so only to tell the steps apart, by the same test as `run`. A step whose fields the first form has, and needs no others, declares nothing.

**An action that needs the password** is declared so: `actions: { 'delete-mailbox': { password: true, run } }`. The handler puts `password: true` on every piece offering it (a page claiming it without the declaration counts as a missing handler). The browser sends the password with the call; the core checks it, keeps it, and signs `confirmed: <action>` into the call's token. The app runs the action only with a token confirming that very action, whatever else the call says: an action's address names no page, and nothing the caller sends decides whether the password is needed. Wrong passwords are counted ([Authentication](authentication.md#attempts)).

`open` and `path` never lead out of the app (`appEndpoint`).

### Shared by all

- **`media`**: an `icon` of the platform's list, an `image` (a path of the app: a provider's logo), or an `account`'s avatar.
- **`status`**: a `tone` (`neutral`, `info`, `success`, `warning`, `danger`) and a word or two ("Ready").
- **`when`**: shows a field or a block only if others of the same form or page hold some value. `{ "field": "outbound", "in": ["relay"] }`, or several under `all` or `any`. Nothing more: anything cleverer is the app's to decide, in the page it answers.
- **A list too long for one answer** has `search: true` and a `cursor`: the core asks `GET …/lists/:list` with `?query=`, `?filter=` and `?cursor=`.

### Which component draws what

The app never chooses a component: it says what a thing is, and the core follows the design system.

| Piece                               | Component                                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| Any row                             | `SettingRow`: an arrow when it opens a page, none when it acts, its status on the right        |
| `toggle`                            | `Switch`                                                                                       |
| `choice`                            | `Segments` for two or three short ones, else `Select`, with a search past nine                 |
| `choices`                           | `Check`                                                                                        |
| `text`, `secret`, `texts`           | `Field`; its help before its error, the error once the person leaves it                        |
| `number`                            | `Stepper` to count, `Slider` when the exact value matters little (`approximate`), else `Field` |
| `date`, `color`, `file`             | `DatePicker`, `Swatches` (the six pastels), `Drop`                                             |
| `account`                           | `Avatar` and its name                                                                          |
| `notice`                            | `Notice`, its action an underlined link                                                        |
| `records`, `steps`, `table`, `more` | `CopyRecord`, `Steps`, `Table`, `More`                                                         |
| `views`                             | `Segments`                                                                                     |
| `status`                            | `Badge`                                                                                        |
| `form`, `confirm`, `password`       | `Dialog`, a sheet from the bottom on a phone                                                   |
| `reveal`                            | `CopyLine`, in a `Dialog`                                                                      |
| `message`, `undo`                   | `Toast`                                                                                        |
| Loading, empty, gone, failed        | `PageState`                                                                                    |

What follows from its rules, the core sees to, for every app: a media on every row of a group or on none; what destroys last, in red; one ink action per screen, a dialog bringing its own; the same page on a phone.

## The hardest case: Artemis's providers

Providers with a logo, several keys for one and an address for another, a different form for each to add, then who does what among those set up, and where:

```json
{
  "title": "Artemis",
  "blocks": [
    {
      "block": "list",
      "id": "providers",
      "title": "Providers",
      "empty": { "title": "No provider yet", "text": "Artemis needs one to answer." },
      "items": [
        {
          "id": "mistral",
          "title": "Mistral AI",
          "description": "Answers · key …7Kq2",
          "media": { "image": "/providers/mistral.svg" },
          "actions": [
            {
              "id": "set-key",
              "label": "Replace the key",
              "form": {
                "title": "Mistral AI",
                "submit": "Save",
                "blocks": [
                  {
                    "block": "section",
                    "fields": [
                      {
                        "kind": "secret",
                        "id": "key",
                        "label": "Key",
                        "set": true,
                        "lastCharacters": "7Kq2"
                      }
                    ]
                  }
                ]
              }
            },
            {
              "id": "remove-provider",
              "label": "Remove",
              "tone": "danger",
              "confirm": {
                "title": "Remove Mistral AI?",
                "text": "Conversations started with it change model.",
                "label": "Remove"
              }
            }
          ]
        }
      ],
      "actions": [
        {
          "id": "add-provider",
          "label": "Add a provider",
          "pick": [
            {
              "id": "anthropic",
              "title": "Anthropic",
              "description": "Answers, web",
              "media": { "image": "/providers/anthropic.svg" },
              "form": {
                "submit": "Save",
                "blocks": [
                  {
                    "block": "section",
                    "fields": [
                      {
                        "kind": "secret",
                        "id": "key",
                        "label": "Key",
                        "set": false,
                        "required": true
                      }
                    ]
                  }
                ]
              }
            },
            {
              "id": "dormice",
              "title": "Dormice",
              "description": "Computer and skills",
              "media": { "image": "/providers/dormice.svg" },
              "form": {
                "submit": "Save",
                "blocks": [
                  {
                    "block": "section",
                    "fields": [
                      {
                        "kind": "text",
                        "id": "url",
                        "label": "Address",
                        "value": "",
                        "format": "url",
                        "required": true
                      },
                      {
                        "kind": "secret",
                        "id": "key",
                        "label": "Token",
                        "set": false,
                        "required": true
                      }
                    ]
                  }
                ]
              }
            }
          ]
        }
      ]
    },
    {
      "block": "section",
      "title": "Who does what",
      "note": "A conversation keeps the model it started with.",
      "fields": [
        {
          "kind": "choice",
          "id": "chat",
          "label": "Answers",
          "value": "mistral:flash",
          "options": [
            {
              "value": "mistral:flash",
              "label": "Mistral Flash",
              "group": "Mistral AI",
              "hint": "The price, per million tokens"
            }
          ]
        },
        {
          "kind": "choice",
          "id": "reasoning",
          "label": "Thinks",
          "value": "low",
          "options": [
            { "value": "none", "label": "Not at all" },
            { "value": "low", "label": "A little" }
          ]
        },
        {
          "kind": "choice",
          "id": "mistral-region",
          "label": "Where Mistral runs",
          "value": "auto",
          "options": [
            { "value": "auto", "label": "Anywhere" },
            { "value": "eu", "label": "Europe", "hint": "+10%" },
            { "value": "us", "label": "United States", "hint": "+10%" }
          ]
        },
        {
          "kind": "choice",
          "id": "images",
          "label": "Draws",
          "value": null,
          "options": [],
          "disabled": "Add OpenAI to draw."
        }
      ]
    }
  ]
}
```

- **Adding a provider in a later version of Artemis** adds an entry to `pick`. Neither the core nor the platform changes.
- **Three keys for Brave Search**: its item gets `details`, a list of its keys with `reorder` and a remove action each, and an "Add a key" action while there is room.
- **A provider that needs more** (an organisation, a project, a budget) adds fields to its form.
- **A provider that signs in with OAuth** answers `open` instead of taking a key.

## Checked against every hard screen

| Screen                            | Said with                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Artemis: memory files             | `list`; each item's action has a `form` with a long `text`                                                                           |
| Artemis: skills (.zip)            | `list`, each item's one field a `toggle`; an action whose form has a `file`                                                          |
| Mail: linking a mailbox           | A `form` asking the address, answered by a `form` with the servers found; "Test" beside submit                                       |
| Mail: a domain's DNS records      | A `notice` saying where it stands, two `views` (short and full names) with `records`, the optional ones under `more`, `refreshAfter` |
| Mail: the sending queue           | `list`; recipients and their errors in `details`; retry and give up as actions                                                       |
| Mail: the server                  | A `section`; its relay is an action with a `form`; its checks a `section` of `info` with a `status`                                  |
| Mail: mailboxes hosted for others | `list` with `search`; a form with an `account`, a `number` in bytes, `texts` for the aliases                                         |
| Google: linking                   | An action answering `open`, then a `toggle` for each service                                                                         |
| Office: the Document Server       | An action whose form has its address and secret together                                                                             |
| Pass: its encrypted settings      | Not sayable: see [What the core can't show](#what-the-core-cant-show)                                                                |

## Growing

Three ways, from the most common to the rarest:

1. **Combine.** Most new needs are an arrangement of what exists. Nothing to release but the app.
2. **Add a piece to the platform.** It is drawn in the design system first, then named here. A new kind of field or block raises the `vocabulary`, a whole number. The core says which it draws on each call, and an app never sends a later piece without a `fallback`: the same thing said with older pieces. A core meeting a piece it doesn't know draws its `fallback`, or a line saying the app needs a newer Ismou. The rest of the page still works. A piece may gain optional parts; it never changes meaning and never goes away.
3. **Draw it yourself.** A `custom` block names a path of the app, a page made to be framed, and a `fallback` (usually a link). The core frames it in the page: same site only, messages checked (`settings-frame.ts`: `ready`, `height`, `page`, `dialog` from the page, `hello` and `view` from Settings), its height followed; the page uses `useSettingsFrame` of `app-react`. The app builds it with the platform's design system. For what is truly its own (a map, a colour curve, a live preview), and never for what the pieces can say: a piece two apps draw themselves belongs to the platform.

## In an app's code

An app doesn't write this JSON by hand: it declares its settings to `@ismou-workspace/app-server`, page by page and action by action, and the platform serves every route above.

```ts
createPlatform({
  settings: {
    administration: {
      overview: (call) => ({ summary: serverSummary(call.locale), entries: [] }),
      pages: {
        main: {
          page: (call) => serverPage(call),
          fields: { region: ({ value }) => setRegion(value) },
        },
      },
      actions: {
        'add-provider': ({ pick, input }) => addKey(pick, input),
        'delete-mailbox': { password: true, run: ({ item }) => remove(item) },
      },
    },
  },
});
```

It refuses to start unless the scopes are exactly the manifest's, each with a `main` page. `checkSettings` of `app-server/testing` walks every page of a definition: an action no code handles, or a page off contract, fails the test.

## Errors

The usual body, with the fields at fault when there are some:

```json
{
  "error": {
    "message": "Check the address.",
    "fields": { "address": "This address isn't complete." }
  }
}
```

| Status              | Means                                                     | The core shows                                       |
| ------------------- | --------------------------------------------------------- | ---------------------------------------------------- |
| `422`               | A value refused                                           | The text under the field, what was typed still there |
| `404`               | The page or the item is gone                              | The page above, saying so                            |
| `409`               | Not now (a domain still has mailboxes)                    | The message                                          |
| `403`               | Not allowed, or a password action without the password    | The message                                          |
| `429` (by the core) | Too many wrong passwords, with `Retry-After`              | How many minutes to wait                             |
| `502` (by the core) | The app failed, is stopped, or answered something invalid | "<App> isn't answering", with a way to try again     |

`403`, `404`, `409` and `422` pass from the app with their `message` and `fields` only; any other failure is the `502`.

The core checks every answer against the schema. A piece it doesn't know is no error (see [Growing](#growing)); a known piece badly formed makes the page invalid.

## Secrets

[Credentials](../conventions/credentials.md) holds as it is: the app seals secrets in its own database, and only their last characters come back. What changes is the way in: they now pass through the core. So:

- the core never writes a settings body anywhere: no log, no activity detail, no error report;
- every settings answer is `Cache-Control: no-store`;
- an app reports to the activity log that a setting changed, never its value.

## What the core can't show

Some settings are out of the core's reach, and must stay so:

- **Encrypted ones.** Pass's server can't read its settings, so the core can't either: its page is a `custom` block, Pass's own page at Pass's own address, framed in Settings. The master password never leaves it.
- **A device's own.** A PIN on this browser, contacts synced to this phone. The phone's apps hold only what belongs to the device and open the web page for the rest.

Artemis changes no setting.

The core's own settings (profile, password, devices, storage, people, apps, backups) are pages of the same format, described by the core. The store, Ismou's updates and the activity log are screens of the core's own.

## A mailbox linked, from end to end

1. The person opens Settings › Mail. The core reads `GET /account/pages/main` from Mail, and draws it.
2. "Link a mailbox" is an `action` whose `form` asks an address and a password. The core posts `link-mailbox`.
3. Mail finds the servers and answers a `form`: the second step, filled in with them.
4. The person confirms. Mail tests the connection, seals the password, answers `goTo: { page: "mailbox", of: "m_41" }` and a message.
5. A refused password is a `422` on `password`: the form stays open, the reason under the field.
