# Web clients (`web/` of an app or of the core)

```
web/src/
  main.tsx                 mounts providers + router. No logic.
  app.router.tsx           routes → pages
  app.paths.ts             client-side paths
  styles.css               @import "@ismou-workspace/ui/styles.css" + @source for the app
  pages/<name>.page.tsx    one page per route; composes features
  features/<feature>/      components and hooks of one feature (layout in features/layout)
  api/<resource>.api.ts    typed HTTP calls (web-kit fetchJson + contract schemas)
```

A web client hosting several interfaces (the core: Artemis, Settings, sign-in) gives each one a top-level folder (`src/<interface>/`) with that same `pages/`, `features/`, `api/` layout, plus `src/shared/` for what they truly share. Interfaces never import each other, and each is a lazy route of `app.router.tsx`.

- UI comes from `@ismou-workspace/ui` only, following [`docs/design-system.md`](../design-system.md): apps assemble design-system components, with no ad-hoc styling.
- Data fetching lives in `use-*.ts` hooks; components only render.
- An app with a native client keeps its own API's calls and hooks in its contracts' `./client` instead of `api/`, for both clients to share (see [Clients](../architecture/clients.md)).
- Entities, of this app or any other provider, come through the relay with `@ismou-workspace/app-react` (`useEntities`, `createEntity`, `updateEntity`, `deleteEntity`, `entityOperationUrl`, `useEntityTypes`): never from a route of the app's own server. Actions are offered by what the entity allows (`useEntityAbility`: its provider implements the operation, the account holds its permission, the app received it), and sharing is always `EntityShareDialog`.
- Generated faces (`Avatar`) are always seeded by the entity's id, never its name: they stay stable across renames and unique per entity.
- Texts: every text a person reads is translated (see below); none is written in a component.

## Live updates

Queries stay fresh by themselves while the page is open (see [Live updates](../architecture/live-updates.md)), through their keys:

- A query whose data comes from entities of type T has a key under `['entities', T, …]` (`entityQueryKeys`), its operations' answers included (`['entities', 'mail.mailbox', 'folders', …]`).
- A query of the app's own data has a key whose root is a topic the app's contracts declare (`['labels', …]`), which its server reports when that data changes.
- A page still invalidates what its own changes touched, at once: the stream only tells the others.
- A query that starts something rather than reads it (opening an editor's session) keeps its key under the rule but never refetches: `staleTime: 'static'`, which invalidation and `reset` pass over.

## The page and its bar

Each page is an `AppPage`: the app's places (`Words`) or a thing's name (`PageHead`), `Display` and filters, `<AppAccount />`, the page, and `<AppBar />` at the bottom with the app's add button (see [Design system](../design-system.md) and [The bar](../architecture/bar.md)). Every view, search and opened thing has an address of its own.

- **Search** is the bar's, across every app. An app's types are `searchable` and its providers' `list` takes `search` and `limit`; its manifest's `search` is the page listing everything found (see [Search, commands and links](../architecture/search-and-commands.md)). A filter of one list is in that list.
- **What a page tells the bar** lives in `features/bar/use-<app>-bar.ts`: `usePageContext` (what it shows and has selected, in English, short), `usePageAction` (what Artemis may do to what is shown) and `usePageCommands`. None changes data: that goes through entities and their tools.
- **Undo.** What can be undone is done at once, on the server, with `useUndoable().done({ message, undo })`: the toast offers it for 8 seconds, `Ctrl Z` while the page lives. What can't asks first. No delayed request stands for an undo.
- **Shortcuts.** `usePlatformShortcuts` adds a page's keys; `?` lists them.
- **Sources.** A list shows all its providers together: `useSourceFilter` feeds `Display`, things from elsewhere carry their `Source` mark, and buttons that can't work on a read-only one are absent. Moving between providers says what is lost first (`describeSourceMove`), and deletes only once the copy is confirmed.
- **Offline.** `PlatformProvider` says when the page lost its connection; `offlineText` says what the app keeps meanwhile.

## Texts and translations

Every text people read (titles, labels, buttons, descriptions, placeholders, `aria-label`s, toasts, empty states, errors the client writes) comes from messages, never from a literal in a component. The account picks its language in Settings; English is the default and the fallback.

```
web/src/translations/
  en.ts      export const en = { <feature>: { … } }: the source, every text of the app
  fr.ts      export const fr: Translation<typeof en> = { … }: may leave texts out (they show in English)
  index.ts   export const useMessages = createMessagesHook({ en, fr })
web/test/translations.test.ts   expect(untranslated(en, fr)).toEqual([]): French stays complete
```

- `const t = useMessages();` then `t.drive.trash.empty`, `t.common.cancel`. Messages are grouped by feature, like `features/`.
- A text with values is a function: `itemCount: (count: number) => (count === 1 ? '1 item' : `${count} items`)`. Never build sentences by concatenating messages: word order differs between languages.
- Where a text is used decides where it lives: an app's own texts in the app (`web/src/translations`); texts several apps share in `@ismou-workspace/translations` (`common` for everyday words, `ui` for the design system's, plus the platform's vocabulary: entities, permissions, access levels, activity). Packages read theirs with `useSharedMessages()`.
- Numbers and sizes format in the language spoken (`useLocale()` with `Intl`), never in a fixed one. Dates and times format with `useFormatLocale()`: English reads day first on 24 hours, as the preview does.
- Constants of texts become hooks or take `t`: module-level arrays of labels can't follow the language.
- Tests find elements by their English texts: tests render in English unless they say otherwise.
