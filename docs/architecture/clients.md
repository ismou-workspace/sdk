# Clients

An app has clients: its web client, served by its own server, and native clients, installed on a device (the Android apps of the [`mobile`](https://github.com/ismou-workspace/mobile) repository) or in a browser (the [Pass](https://github.com/ismou-workspace/pass) extension, in the app's own repository). Both speak to the same API of the app's server, read the same app session and entities, and hear the same live updates: only how they reach the server differs.

## How a client reaches its app

`@ismou-workspace/app-client` holds what every client does, with React and TanStack Query and no DOM: the typed calls (`fetchJson`, `fetchNoContent`, `fetchResponse`, `uploadForm`), the query client, the app session (`useAppSession`), entities through the relay (`useEntities`, `createEntity`…), the launcher, the directory and live updates. They go through a **transport** (`AppTransport`), one per runtime:

| Client          | Transport                                                                                                             | Who it is                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A web page      | `sameOriginTransport`, the default: paths on the page's origin under the app's base path (`appPath`), with the cookie | The app session's cookie ([Authentication](authentication.md))                           |
| A native client | Its own, set once at start (`setAppTransport`): the app's address, with a Bearer token                                | A [native session](authentication.md#native-clients) of the app, opened again on a `401` |

`appUrl(path)` gives the address of a path of the app, for what the client doesn't fetch itself (a picture's source); `relayed(corePath)` the address of a core path through the app's relay. A transport sends forms with `XMLHttpRequest` (`xhrUpload`), which tells how much went out.

## What each client adds

- **The web** (`@ismou-workspace/app-react`, `@ismou-workspace/web-kit`): `PlatformProvider` (the session, sign-in redirects, the unenrolled page, live updates following the page's visibility), the dialogs picking and sharing entities, the launcher's menu, the assistant's dock, navigation and forms. Both also re-export what now comes from `app-client`.
- **A native client** (`@ismou-workspace/mobile-platform`, in the `mobile` repository): its transport, and a provider doing what `PlatformProvider` does with the device's Ismou account (signing in, consent), its live updates following the app's state (in front or in the background).
- **A browser extension** (Pass' `extension/`): its transport, its sign-in (`identity.launchWebAuthFlow`, to the claimed HTTPS address the browser gives it) and its native session, held by its background alone (it alone uses the refresh token, which rotates), its pages asking it for the session's token.

Live updates take whether the client is shown from their caller (`Visibility`): the page's `visibilitychange`, or the app's state on a device. See [Live updates](live-updates.md).

## An app's own client

An app's own API, as its clients call it (the calls, their hooks, its streams), lives in its contracts package, behind `./client` (`@ismou-workspace/<app>-contracts/client`), built on `app-client`: its web client and its native client share it, and neither copies it. React, TanStack Query and `app-client` are optional peers there, so its server, which imports the contracts only, needs none of them. What is drawn stays in each client: the web with `@ismou-workspace/ui`, a native client with its own components.
