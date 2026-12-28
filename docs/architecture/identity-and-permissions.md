# Identity and permissions

- The person entity is **Account** (`{ id, email, name }`). Code never says "user"; only translations display "User".
- Two kinds of permissions, both OAuth scopes:
  - **core permissions** `<namespace>[:<resource>]:<action>` (`packages/contracts/src/permissions.ts`): `account:*`, `directory:read`, and `admin:*`, which administer the platform and are **never delegable** to apps (a manifest cannot even request them);
  - **type permissions** `<type>:<permission>` (`calendar.event:write`), declared by entity types (see [Entities](entities/README.md)).
- **Permissions on every type.** A manifest may ask for `*:<permission>` (`*:read`, `*:write`): that permission on every type declaring it, those enrolled later included (an assistant's). The core expands it against the types enrolled at that moment, for the authorization request, the consent and the token's scope: consents and tokens hold concrete permissions only. Contracts helpers say what covers what (`permissionCovers`, `isCoveredBy`, `coveredPermissions`) and expand it (`expandPermissions`). Its labels name the permission alone ("See entities of every type"), and the review warns about it (`any_type_permissions`).
- No roles. Every account holds every delegable core permission and every type permission over its own entities; only administration is granted, account by account: the first account, created when the platform is set up (the sign-up page then says it is the administrator's), receives every `admin:*` permission, and holders of `admin:accounts:write` edit the grants of _other_ accounts (nobody edits their own); the last holder can't delete its own account.
- **Who signs up.** Once the first account exists, sign-up is closed: only invitations let accounts in, unless an administrator opens it to anyone (Settings › Admin › People, `admin:accounts:write`; `CORE_API_PATHS.signUpSetting`). An invitation (`CORE_API_PATHS.invitations`) is a link to the register page carrying a random token (`INVITATION_PARAM`): the core keeps only its hash, shows the link once, and accepts it once, within its lifetime (1, 7 or 30 days), for its address only when it names one; administrators revoke it while unused. The register page asks `CORE_API_PATHS.registrationPolicy` what it offers (`setup`, `open`, `invitation`).
- Permission labels are neutral ("View contacts", not "View your contacts"): the same words serve the admin, the consent screen and the share dialog.
- Each account manages itself in Settings: name and email, password (changing it signs every other device out), its [devices](authentication.md#devices), deletion (password required; it drops its browser sessions and every OIDC session, grant and token issued for it, then tells every enrolled app: see [Account deletion](account-deletion.md)).
- An app receives `requested ∩ declared in its manifest (expanded) ∩ held by the account`, once the account consented (see [Consent](authentication.md#consent)).

## Who may ask settings

The core decides who may read or change each app's settings, and each of its own administration pages: see [Settings](settings.md#who-may-ask).

## One origin an app

Permissions hold in the browser because every app has an origin of its own (a subdomain, `<id>.localhost`, or a port at an IP address), never a path of the core's: an app's page acts as the person on that app only. The core and every app take a change only from their own exact `Origin`, and name their cookies after themselves (see [Marketplace](marketplace.md#an-apps-address)).

## Sharing and the directory

Permissions say what an **app** may do for an account; **sharing** says which **entities** of other accounts that account reaches. Both live in the core, for every entity type alike: see [Entities › Sharing](entities/permissions-and-sharing.md#sharing). Apps store no share.

- **Directory**: the core's `GET /api/directory/accounts` (`?search=` or `?ids=`) returns identities only and requires `directory:read`; called with a bearer token, the token's scope must hold it too. Web clients reach it through the relay to pick whom to share with.
