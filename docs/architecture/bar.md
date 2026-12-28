# The bar

One bar at the bottom of every page searches every app, runs commands and speaks to Artemis, the core's assistant. It is drawn closed by the page itself, and opens as a page of the core: neither search nor Artemis is ever reachable with an app's token, or any app could read everything through them.

## Closed, in the app

`<AppBar />` of `@ismou-workspace/app-react` draws it in `AppPage`'s `bar`: the launcher, the field and the add button. It needs nothing from the core to be there at the first paint. `SelectionBar` and `DropBar` take its place (`instead`), and the toasts, the notifications and the connection show above it. The core's own pages draw it themselves, without a frame.

## Open, in the core

A click, `/`, `Ctrl K`, `Ctrl J` or typing opens the core's page `/bar` (`Launcher.bar.url`) over the window, in a modal `<dialog>`. It draws the bar at the same place, then results, commands and Artemis's answer above it, with the core's own session. What was typed goes with `open`.

- **One site only.** The frame is used when both pages share an origin, or both live on the core's host or its subdomains, over the same scheme (`canFrameCorePage`): then the core's session cookie reaches it. Otherwise the field is a link to the page.
- **Loading.** The frame is loaded two seconds after the page shows, or as soon as the person comes to the bar, and stays loaded while the app navigates. Without `ready` in 10 seconds it is taken away, and the bar says it isn't responding, with a way to try again.
- **The frame** has `allow="microphone; clipboard-write"` and `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-top-navigation-by-user-activation"`: a result of another app opens in the same tab on a click.
- **Focus** goes back where it was once the bar closes.
- **Signed out**, the framed page can't send the browser anywhere (sign-in refuses frames): it offers to sign in, opening it in a window that ends on `/bar/signed-in` and closes itself, and reads the session until signed in.
- **The session** is the core's own, on the core's pages: the bar's page routes `/bar` and `/bar/signed-in` only, reaching neither sign-in nor the settings, and it is the only page of the core other origins may frame.

## The bridge

`packages/contracts/src/bar.ts`, channel `ismou-bar`, version 1 (`BAR_BRIDGE_VERSION`). Each side checks every message against its schema and sizes (`BAR_LIMITS`) and drops the rest.

| Direction    | Message                                     | Carries                                                                            |
| ------------ | ------------------------------------------- | ---------------------------------------------------------------------------------- |
| embed → host | `ready`                                     |                                                                                    |
| host → embed | `hello`                                     | the host app (`appId`, `name`, `url`), the page's title                            |
| host → embed | `context`                                   | `PageContext`: title, description, entities, actions, commands, `localSearch`      |
| host → embed | `open`                                      | `mode` (`search` or `ask`), `text`, `attach` (the selection)                       |
| embed → host | `run-action`, `run-command`                 | `callId`, the name, the input or the text                                          |
| host → embed | `action-result`                             | `callId`, then `ok` with an `output`, a `label` and maybe an `undo`, or an `error` |
| embed → host | `local-search`, answered by `local-results` | the query; titles and paths, or `locked`                                           |
| embed → host | `navigate`                                  | a path of the host app, opened by its router                                       |
| embed → host | `close`                                     |                                                                                    |

**Trust.** The embed trusts a message only from its parent window, from the origin of an app of the launcher that `hello` names (`embedTrustsHello`). The host trusts a message only from its frame's window and from the origin of `bar.url` (`hostTrusts`). What `open` carries fills the field and is never searched, asked or run by itself: the person presses Enter in the core's page. No message to the host carries a result, an answer or a title. In a frame, a confirmation takes no click during its first 500 ms on screen, nor in a frame under 320 × 200.

## What a page tells

Hooks of `@ismou-workspace/app-react`, each holding while its component is mounted. Words for Artemis are in English; words on screen in the person's language.

- `usePageContext({ title, description, entities })`: what the page shows and has selected.
- `usePageAction({ name, description, input, run, describe? })`: something Artemis may do here.
- `usePageCommands([...])`: what the person can do here, listed in the bar.
- `usePageLocalSearch(query => …)`: results the page finds itself (Pass, unlocked). The core shows their titles and sends them nowhere: Pass is never searched by the server.

**A page action or command only changes what the page shows** (navigating, selecting, filtering, scrolling to). Data changes go through entities and their [tools](entities/tools.md).

## Artemis

Artemis is part of the core: its page at `/`, its conversations, and its answers in the bar. No app declares itself the assistant, and there is nothing to install. It reaches every entity type at every provider for the signed-in account, with the [tools](entities/tools.md) types declare; what others share with the account keeps the share's limits. It acts as `artemis`, an id no app or device application may take. Who calls it: the core's own pages with the core session, and device applications the account allowed (`artemis:use`). How it works is the core's documentation ([Artemis](https://github.com/ismou-workspace/core/blob/main/docs/artemis.md)).
