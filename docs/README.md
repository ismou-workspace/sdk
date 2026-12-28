# Documentation

The platform's documentation: read it before changing anything, in any repository of Ismou. The conventions and the design system are binding. Each app documents itself in its own repository.

## Architecture (`architecture/`)

- [Overview](architecture/overview.md): what the platform is, its repositories and packages.
- [Identity and permissions](architecture/identity-and-permissions.md): accounts, core and type permissions, the directory.
- [Enrollment](architecture/enrollment.md): manifests, review, updates, revocation, security events.
- [Marketplace](architecture/marketplace.md): app repositories, compatibility with the core, bundles and the runtime, installing and running apps in the core, deploying.
- [Core updates](architecture/core-updates.md): the launcher, releases of the core, updating and rolling back.
- [Authentication](architecture/authentication.md): sessions, the authorization server, the relay, consent, sign-out.
- [Entities](architecture/entities/README.md): entity types, the envelope, permissions and sharing, operations, providers.
- [Clients](architecture/clients.md): an app's web and native clients, how they reach it (the transport), an app's own client in its contracts.
- [Live updates](architecture/live-updates.md): providers report changes, the core streams them to the pages that may read them, pages refetch.
- [The bar](architecture/bar.md): the bar at the bottom of every page, the core's page it opens, the bridge, page context and actions, Artemis.
- [Search, commands and links](architecture/search-and-commands.md): what the bar finds and runs, and the addresses apps open.
- [Notifications](architecture/notifications.md)
- [Account data](architecture/account-data.md): usage, export, trash.
- [Settings](architecture/settings.md): how apps describe their settings and the core draws them, in one place.
- [Account deletion](architecture/account-deletion.md)
- [Activity log](architecture/activity-log.md)
- [Core storage](architecture/storage.md)
- [Persistence and runtime](architecture/persistence-and-runtime.md): databases, deployment, backups and restore.

## The core and the apps

- [The core web client](https://github.com/ismou-workspace/core/blob/main/docs/core-web.md): Artemis, Settings and the sign-in pages.
- [Contacts](https://github.com/ismou-workspace/contacts/blob/main/docs/contacts.md), [Calendar](https://github.com/ismou-workspace/calendar/blob/main/docs/calendar.md), [Drive](https://github.com/ismou-workspace/drive/blob/main/docs/drive.md), [Google bridge](https://github.com/ismou-workspace/google/blob/main/docs/google.md), [Other servers](https://github.com/ismou-workspace/dav/blob/main/docs/dav.md), [Office](https://github.com/ismou-workspace/office/blob/main/docs/office.md), [Artemis](https://github.com/ismou-workspace/core/blob/main/docs/artemis.md), [Notes](https://github.com/ismou-workspace/notes/blob/main/docs/notes.md), [Pass](https://github.com/ismou-workspace/pass/blob/main/docs/pass.md)

## Conventions (`conventions/`)

When something isn't covered, follow the closest existing example and extend these files.

- [Libraries](conventions/libraries.md): never reinvent the wheel.
- [Naming](conventions/naming.md)
- [Backend layout](conventions/backend.md)
- [Packages](conventions/packages.md)
- [Releasing](conventions/releasing.md): the order across repositories, what to check before publishing, pushing.
- [Migrations](conventions/migrations.md)
- [Web clients](conventions/web-clients.md): layout, texts and translations.
- [Tests](conventions/tests.md)
- [Formatting and types](conventions/formatting-and-types.md)
- [Platform protocol](conventions/platform-protocol.md): how apps and the core trust each other.
- [Credentials](conventions/credentials.md): outside services' keys, secrets and tokens, sealed in the app's database.

## Design system

- [Design system](design-system.md): how screens are built from `@ismou-workspace/ui`.
