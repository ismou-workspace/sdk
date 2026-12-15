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

A web client hosting several interfaces (the core: Account, Admin, sign-in) gives each one a top-level folder (`src/<interface>/`) with that same `pages/`, `features/`, `api/` layout, plus `src/shared/` for what they truly share. Interfaces never import each other, and each is a lazy route of `app.router.tsx`.

- UI comes from `@ismou-workspace/ui` only, following [`docs/design-system.md`](../design-system.md): apps assemble design-system components, with no ad-hoc styling.
- Data fetching lives in `use-*.ts` hooks; components only render.
- An app with a native client keeps its own API's calls and hooks in its contracts' `./client` instead of `api/`, for both clients to share (see [Clients](../architecture/clients.md)).
- Entities, of this app or any other provider, come through the relay with `@ismou-workspace/app-react` (`useEntities`, `createEntity`, `updateEntity`, `deleteEntity`, `entityOperationUrl`, `useEntityTypes`): never from a route of the app's own server. Actions are offered by what the entity allows (`useEntityAbility`: its provider implements the operation, the account holds its permission, the app received it), and sharing is always `EntityShareDialog`.
- Avatars (`EntityAvatar`, `AccountMenu`) are always seeded by the entity's id, never its name: they stay stable across renames and unique per entity.
- Texts: every text a person reads is translated (see below); none is written in a component.

## Live updates

Queries stay fresh by themselves while the page is open (see [Live updates](../architecture/live-updates.md)), through their keys:

- A query whose data comes from entities of type T has a key under `['entities', T, …]` (`entityQueryKeys`), its operations' answers included (`['entities', 'mail.mailbox', 'folders', …]`).
- A query of the app's own data has a key whose root is a topic the app's contracts declare (`['labels', …]`), which its server reports when that data changes.
- A page still invalidates what its own changes touched, at once: the stream only tells the others.
- A query that starts something rather than reads it (opening an editor's session) keeps its key under the rule but never refetches: `staleTime: 'static'`, which invalidation and `reset` pass over.

## Search across the app

Every app holding things people look for gives its `AppFrame` a `search`: a `SearchPalette` (see the [design system](../design-system.md)), in a component of `features/search/` with its data in `use-*.ts` hooks.

- **Where results come from**: entities as every entity read, through the relay (`listEntities` / `useEntities` with the list operation's `search` parameter; a provider whose list lacks one adds it). What is not an entity (an app's own records, the core's administration) comes from a route of the app's own server, `GET /api/search?q=…&kind=…` (its path in the app's contract), answering `{ groups: [{ kind, total, items }] }`: each kind's first results and how many match in all.
- **What it searches**: names first, then what helps find a thing (an email, a place, a message's text), lower case and without accents, as the lists already do. A few results per kind (5) while the palette shows every kind; more (up to 50) once a chip narrows it to one. With no query, the recent items (or the next events).
- **Typing**: the query reaches the server once typing settles (250 ms, `use-debounce`), and the results shown stay the last ones until the next arrive (`placeholderData: keepPreviousData`), `loading` meanwhile.
- **Opening a result** goes where the app shows that thing (its route), never a page of the search's own. The app's page listing every result of a query, when it has one, is the palette's `onSeeAll`.
- **Texts**: the placeholder names the app ("Search in Drive"); the kinds' labels are the app's own.

## The assistant

Every app where people work on something renders `<AssistantDock />` beside its `AppFrame` (a sibling, not a prop), in its layout route so the dock stays across navigation (see [Assistant](../architecture/assistant.md)). What its pages tell the assistant lives in `features/assistant/use-<app>-assistant.ts`:

- `useAssistantContext`: what the page shows (the view, the dates shown, the folder open) and the entities it shows or has selected, for the model, in English, short.
- `useAssistantAction`: what the page does when asked, named in lowercase words joined by underscores (`show_date`), described in English, its input a zod schema defined at module level. An action only changes what the page shows (navigating within the app, selecting, filtering, scrolling to): data changes go through entities, never through an action.

## Texts and translations

Every text people read (titles, labels, buttons, descriptions, placeholders, `aria-label`s, toasts, empty states, errors the client writes) comes from messages, never from a literal in a component. The account picks its language in Account › Appearance; English is the default and the fallback.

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
- Dates, numbers and sizes format in the language spoken (`useLocale()` with `Intl`), never in a fixed one.
- Constants of texts become hooks or take `t`: module-level arrays of labels can't follow the language.
- Tests find elements by their English texts: tests render in English unless they say otherwise.
