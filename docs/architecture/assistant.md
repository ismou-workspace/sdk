# Assistant

One enrolled app may offer itself as the platform's **assistant**: every other app then shows its button floating over the window, and opens the assistant over it. The assistant sees what the page shows, runs the page's actions when asked, and reaches the account's entities of every type through the core. The platform names no assistant: it says "assistant", and any app declaring the capability can be it.

## Which app

- **Declaring it.** A manifest says `assistant: { embed: '<path>' }`: the page of the app made to be framed (its **embed**), a path of the app like its other paths. Declaring or changing it widens trust: it waits for an administrator (see [Enrollment](enrollment.md)), whose review says the app "offers itself as the assistant in every app".
- **Choosing it.** The launcher names it (`Launcher.assistant`: `appId`, `name`, `iconUrl`, `embedUrl`): the first app in the apps' order that declares one and that the account can open. `null` when there is none: no dock anywhere. Admin › Applications marks each app declaring one "Assistant", and the one in use.
- **What it may do.** Its manifest usually asks for `*:read` and `*:write` (see [Identity and permissions](identity-and-permissions.md)): the entities of every type, as the account consents to them. It reads and changes them through the core like any app, as its server's relay does (see [Operations](entities/operations.md)). It lists the types it can offer with `GET /api/entity-types/providers` (`CORE_API_PATHS.entityProviders`): who provides each type its token can list, in the apps' order, and whether the account consented to each. A type is offered when one of its providers is `consented`. A type may say its entities are files (`file`, see [Entity types](entities/entity-types.md)): the assistant reads their content as an attachment.

## The dock

An app renders `<AssistantDock />` (`@ismou-workspace/app-react`) beside its `AppFrame`, in its layout, so it stays across the app's routes. The dock reads the launcher, and renders nothing without an assistant, or in the assistant itself. Apps that are no place to ask anything (an editor, a bridge, the core's Account and Admin) have none.

- **The button.** While the assistant is closed, the dock draws its button (`AssistantFab`): the pink Artemis mascot, round, floating in the window's bottom-right corner, named "Ask <name>", its tooltip giving the shortcut ⌘J / Ctrl J. It thinks while the frame loads; when the assistant does not answer, it says "Unable to reach <name>". Pressing it, or ⌘J / Ctrl J anywhere on the page, opens the assistant (`open`, below).
- **Framing.** It frames the embed only when both pages are one site: they share an origin, or both live on the core's host or its subdomains, over the same scheme (`canFrameAssistant`). Then the assistant's session cookie reaches its frame. Otherwise the button is a link opening the assistant in a new tab, and ⌘J / Ctrl J opens that tab.
- **Closed and open.** The frame is never unmounted: while the assistant is closed it stays loaded and hidden, so its page keeps its state across the app's navigation. Opened, it covers the window, transparent (`fixed inset-0`): what the embed draws shows over the app, the app seen through. The frame is transparent (`html[data-frame="transparent"]`, see the [design system](../design-system.md)).
- **What the embed draws.** Its panel (`AssistantPanel`): its composer, its answers and the confirmations it asks for, in a centred column near the top of the window, the page dimmed behind it. A click beside the column, or Escape, closes the panel and the frame (`close`).
- **The colour.** The assistant is the pink Artemis mascot: its panel takes a `primary` colour (Artemis passes its pink), and the frame's URL carries no colour.
- **Loading.** The frame loads with the app. Until the embed says `ready`, the button thinks. If it doesn't say `ready` within 10 seconds (`ASSISTANT_READY_TIMEOUT_MS`), the button says the assistant can't be reached, and an open frame closes. The page's content is untouched by the frame: while the panel is open, the transparent frame covers the window (the page seen through it, its clicks reaching the frame) until the panel closes; closed, the frame is hidden and covers nothing.
- **Focus.** `open` asks the embed to open its panel and focus its composer; asked before `ready`, it is sent once the embed is ready. Closing the frame gives the focus back to what had it when it opened: the button that opened it, which stays mounted (hidden while the frame is open).
- **The frame** is `allow="microphone; clipboard-write"` (dictation, copying an answer) and `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"`. Its title is translated.
- **Embeddable pages.** Browsers frame a page only when it allows it. The assistant's server makes its embed pages embeddable: `createApiApp({ embeddable: { paths, ancestors: platform.frameAncestors } })` (`@ismou-workspace/server-kit`). Their responses drop `X-Frame-Options` and send `Content-Security-Policy: frame-ancestors 'self' <origins>`. The origins are the enrolled apps', from `GET /api/apps/origins` (`CORE_API_PATHS.appOrigins`, for an app calling as itself), cached a minute. Every other page keeps `X-Frame-Options: SAMEORIGIN`.
- **Signing in.** The embed never signs in inside the frame: the core's sign-in and consent pages can't be framed. Its `PlatformProvider` takes `signIn={{ kind: 'popup', returnPath, signedOut }}`: unauthenticated, it shows a "Connect" button opening sign-in in a popup (or what `signedOut(connect)` draws: the embed, one line), which returns to `returnPath`, a page of the embed that closes itself. The embed reads its session again each time its window regains focus, and every 1.5 seconds once the popup opened (a frame may never get the focus back), for ten minutes at most.

## The bridge

The app's page (the **host**) and the embed talk with `postMessage`, in versioned messages (version 2, `ASSISTANT_BRIDGE_VERSION`, `@ismou-workspace/contracts/assistant.ts`). Each side checks every message against its schema and limits (`ASSISTANT_LIMITS`: lengths, counts, JSON sizes) and drops messages of another channel or version.

1. **Handshake.** The embed posts `ready` to its parent, to any origin, with no data, once it draws something (signed out too), and again when what it draws changes (signed in). The host answers each `ready` with `hello` to the embed's exact origin, with the host app (`appId`, `name`, `url`) and the page's title, then the page's context.
2. **Host → embed:** `hello`; `context` (the page context, sent again on each change, debounced); `action-result` (`callId`, then `ok` with an `output`, or an `error`); `open` (the person asked for the assistant, by its button or ⌘J / Ctrl J: the embed opens its panel and focuses its composer).
3. **Embed → host:** `ready`; `run-action` (`callId`, `action`, `input`); `close` (the panel closed, by Escape or a click beside it: the host hides the frame).

The frame covers the window while open, so the embed sends no size: its panel is laid out within the window.

**Trust.** The embed trusts a message only when it comes from its parent window, from the origin of an app of the launcher, and `hello.appId` names that app (`embedTrustsHello`: several apps may share an origin). The host trusts a message only when it comes from its frame's window, from the embed's origin (`hostTrusts`).

## What the page tells

A page describes itself with two hooks of `@ismou-workspace/app-react`. They work anywhere under `PlatformProvider` and cost nothing without a dock.

- `useAssistantContext({ title, description, entities })`: what this part of the page shows, for the model, in English. Pieces merge in the order they mounted: the last title names the page (the document's title otherwise), descriptions follow each other, entities appear once (`PageEntity`: the reference, `via`, the title, whether it is `selected`), selected ones kept first past the limit.
- `useAssistantAction({ name, description, input, run })`: something the page does when asked. `input` (a zod schema, defined once outside the component) becomes the action's JSON Schema (`z.toJSONSchema`); `run` gets input checked against it and answers small JSON, or throws to say why it can't.
- `useAssistantRegistry()`: the page's registry, which the dock reads. Tests read the page's context from it (`pageContext(fallbackTitle)`) and run its actions (`runAction(name, input)`) without a dock.

**A page action only changes what the page shows**: navigating within the app, selecting, filtering, scrolling to something. Data changes go through entities, never through a page action: the assistant changes an event with the core's entity operations (asking the person first when it judges it worth it), and the page shows the change as any other.
