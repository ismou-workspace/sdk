# @ismou-workspace/app-react

What makes a web client an app of Ismou: session and sign-in, the bar, entities, sharing, the account menu. Its calls and data hooks come from `@ismou-workspace/app-client`, which it re-exports.

Part of the [Ismou SDK](https://github.com/ismou-workspace/sdk): the packages the core and every app of [Ismou](https://github.com/ismou-workspace) are built with, each package released on its own.

## Install

```sh
pnpm add @ismou-workspace/app-react
```

Peer dependencies: `react`, `react-dom`, `react-router`, `@tanstack/react-query`. The stylesheet is `@ismou-workspace/ui`'s; let Tailwind read this package's classes too:

```css
@import "@ismou-workspace/ui/styles.css";
@source "./";
@source "../node_modules/@ismou-workspace/app-react/dist";
```

## The platform

`PlatformProvider` goes around the app's router, inside a `QueryClientProvider`. It signs the person in, keeps queries fresh, and holds the core's page of the bar, so that it stays loaded while the app navigates.

```tsx
<QueryClientProvider client={createQueryClient()}>
  <PlatformProvider>
    <RouterProvider router={router} />
  </PlatformProvider>
</QueryClientProvider>;
```

The core's own web client holds its session itself and uses `HostSessionProvider`.

## The bar

`AppBar` is the closed bar, drawn by each page in `AppPage`'s `bar`. It needs nothing from the core to appear; a click, `/`, `Ctrl K`, `Ctrl J` or typing opens the core's page over the window. Where the app and the core aren't one site, the field is a link to it.

```tsx
<AppPage bar={<AppBar add={{ label: t.newNote, onAct: create }} />}>…</AppPage>;
```

| Prop          | What                                                                                  |
| ------------- | ------------------------------------------------------------------------------------- |
| `placeholder` | "Search or ask Artemis" unless said                                                   |
| `add`         | One thing to make (`{ label, onAct }`), or a menu (`{ label, items }`)                |
| `instead`     | In place of the bar while something is selected or dragged: `SelectionBar`, `DropBar` |
| `above`       | A pill above the bar: `ImportTracker`                                                 |

`useOpenBar()` opens it from elsewhere: `open({ mode: 'ask', attach: selection })`.

## What the page tells the bar

Each holds while its component is mounted. Words for Artemis are in English; words on screen in the person's language.

| Hook                                                              | What                                                                                                                                                                                       |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `usePageContext({ title, description, entities })`                | What the page shows and has selected                                                                                                                                                       |
| `usePageAction({ name, description, input, run, describe? })`     | Something Artemis may do here. It changes what the page shows, never data. `input` is a zod schema, kept outside the component; `describe` words the trace and names the action undoing it |
| `usePageCommands([{ name, icon, label, keywords, run, match? }])` | What the person can do here, listed in the bar. With `match`, offered only for the texts it answers                                                                                        |
| `usePageLocalSearch(query => …)`                                  | Results the page finds itself, never sent to a server (Pass)                                                                                                                               |

```tsx
usePageAction({
  name: 'show_date',
  description: 'Shows the week of a date.',
  input: ShowDateInput, // z.object({ date: z.iso.date() })
  run: ({ date }) => goTo(date),
});
```

## The account, sharing, picking

`<AppAccount />` goes in `AppPage`'s `account`: the account, the storage, the app's settings, all settings, the sources, the administration, the keyboard shortcuts and signing out.

`EntityShareDialog` shares one thing or several of a type:

```tsx
<EntityShareDialog
  open={sharing}
  onClose={close}
  title={t.share(calendar.name)}
  text={t.whoSeesWhat}
  targets={[entityTarget(calendar)]}
  extraLevel={{ label: t.busyOnly, hint: t.busyHint, targetOf: busyTargetOf }}
  onLeft={goHome}
/>;
```

Levels are the type's own when it declares `levels`, else reader, writer and manager. `extraLevel` is a share of another type, listed first: giving it takes the other away, and the reverse.

`EntityPickerDialog` picks entities of some types:

| Prop                       | What                                                 |
| -------------------------- | ---------------------------------------------------- |
| `open`, `onClose`, `title` |                                                      |
| `text`                     | A sentence about what picking does                   |
| `types`                    | The types picked from                                |
| `filter`                   | Which entities are offered                           |
| `multiple`                 | Several at once; else one pick answers               |
| `sources`                  | Offers to show one source only                       |
| `note`                     | `{ label }`: a line written with the pick            |
| `onPick(entities, note)`   | What was picked: `EntityTarget`, `title`, `provider` |

## Undo

An action is done at once on the server; `useUndoable` offers the real inverse call, in a toast for 8 seconds and by `Ctrl Z` for as long as the page lives (20 deep).

```ts
const { done } = useUndoable();
done({ message: t.archived, undo: () => unarchive(id) }); // no `undo`: a 4 s toast
```

`duration` keeps the toast longer (a held email).

## Keyboard

`PlatformProvider` answers `?` (the list), `Ctrl Z`, and `G` then an app's letter; the bar `/`, `Ctrl K`, `Ctrl J` and `C` (its add button). A list or a page adds its own:

```ts
usePlatformShortcuts([{ keys: 'E', label: t.archive, run: archive, when: selected }], {
  group: 'Mail',
});
```

`keys` is as the list shows it (`J`, `Shift X`, `Ctrl E`, `Delete`, `Space`); without `run`, it is only listed. Nothing runs while typing, in a dialog, in a menu or with the bar open.

## Sources, settings frame

- `useSourceFilter(sources, appId)`: `items` for `Display`'s menu, `active`, and `shows(entity)`; the choice lives in the address (`?source=`).
- `useSettingsFrame({ page, onPage })`: the page Settings frames (a `custom` block). Answers `framed`, `view` (the part on screen) and `setDialog`.

## What needs no code

`PlatformProvider` applies the account's compact rows and reduced motion, says when the page is offline (`offlineText` adds what the app keeps meanwhile), shows notifications, has the other apps prefetched, and draws the loading, not responding, waiting for approval and signed out states. A bar drawn by hand (the core's) puts `<PlatformMessages />` above it.

## Documentation

- [The platform's documentation](https://github.com/ismou-workspace/sdk/tree/main/docs): architecture, conventions, design system.
- [Source](https://github.com/ismou-workspace/sdk/tree/main/packages/app-react)

## License

[MIT](LICENSE)
