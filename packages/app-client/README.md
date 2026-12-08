# @ismou-workspace/app-client

What makes any client of an Ismou app, web or native, talk to it: its transport, typed calls, the app session, entities through the relay, live updates. Headless: React and TanStack Query, no DOM. Web clients use it through `@ismou-workspace/app-react` and `@ismou-workspace/web-kit`; the mobile apps set their own transport (`setAppTransport`).

Part of the [Ismou SDK](https://github.com/ismou-workspace/sdk): the packages the core and every app of [Ismou](https://github.com/ismou-workspace) are built with, each package released on its own.

## Install

```sh
pnpm add @ismou-workspace/app-client
```

## Documentation

- [Clients](https://github.com/ismou-workspace/sdk/blob/main/docs/architecture/clients.md): how a client reaches its app, on the web and on a phone.
- [The platform's documentation](https://github.com/ismou-workspace/sdk/tree/main/docs): architecture, conventions, design system.
- [Source](https://github.com/ismou-workspace/sdk/tree/main/packages/app-client)

## License

[MIT](LICENSE)
