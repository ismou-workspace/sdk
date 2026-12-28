# Ismou SDK

The packages every part of [Ismou](https://github.com/ismou-workspace) is built with, published on npm under `@ismou-workspace/*`, and the platform's documentation ([`docs/`](docs/README.md)).

| Package                         | For                                                                                                |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| `@ismou-workspace/contracts`    | The platform's language: accounts, permissions, entity types, protocol paths and payloads.         |
| `@ismou-workspace/app-client`   | What makes any client, web or native, talk to its app: transport, session, entities, live updates. |
| `@ismou-workspace/app-server`   | What makes a server an app of the platform: enrollment, sign-in, the relay, providers.             |
| `@ismou-workspace/app-react`    | What makes a web client an app of the platform: session, sign-in, the bar, entities, sharing.      |
| `@ismou-workspace/ui`           | The design system.                                                                                 |
| `@ismou-workspace/translations` | Texts shared by the web clients, in English and French.                                            |
| `@ismou-workspace/server-kit`   | Node plumbing: SQLite, errors, validation, cookies, logs, `ismou-bundle-server`, `ismou-pack-app`. |
| `@ismou-workspace/web-kit`      | Browser plumbing: typed fetch, query client.                                                       |
| `@ismou-workspace/test-kit`     | Test helpers: servers on ephemeral ports, a cookie-jar browser.                                    |
| `@ismou-workspace/tsconfig`     | The TypeScript configurations.                                                                     |

## Develop

Node 26 and pnpm 11.

```sh
pnpm install
pnpm lint && pnpm typecheck && pnpm test
pnpm build   # each package's dist/, what npm gets
```

## Release

Each package is released on its own: raise the version of those that changed, then push.

```sh
pnpm bump ui patch                     # @ismou-workspace/ui 0.5.0 → 0.5.1
pnpm bump contracts app-server minor   # several at once
git commit -am "Release ui 0.5.1" && git push
```

A package depending on a raised one gets a patch release too when the new version falls out of the range it was published with (`0.6.0` is out of `^0.5.0`): `pnpm bump` says so.

Each push to `main` runs `.github/workflows/release.yml`: it checks and builds everything, then publishes, with npm trusted publishing, every package whose version npm doesn't have yet (dependencies first), and tags each one (`ui@0.5.1`). A push raising nothing publishes nothing. The apps and the core take a patch or minor release within their ranges by themselves (their `sdk-refresh` workflow).

## License

[MIT](LICENSE)
