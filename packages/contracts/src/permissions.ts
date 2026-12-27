import { z } from 'zod';

/*
 * Permissions, which double as OAuth scopes. Two kinds:
 * - core permissions, `<namespace>:<resource>:<action>` or `<namespace>:<action>`: the core's own
 *   (accounts, administration, the directory), listed below;
 * - type permissions, `<type>:<permission>` (`calendar.event:write`): declared by the entity
 *   types apps bring (see `entity-types.ts`), unknown to the core until an app declares them.
 * A manifest may also request a type permission on every type (`*:read`, `AnyTypePermission`),
 * which the core expands into type permissions: no token or consent ever holds one.
 *
 * Non-admin permissions are relative to the connected account. They never name one entity:
 * which entities of others an account reaches is decided by sharing.
 */

/** The core's own permissions. */
export const CORE_PERMISSIONS = [
  'account:read',
  'account:write',
  'artemis:use',
  'admin:accounts:read',
  'admin:accounts:write',
  'admin:apps:read',
  'admin:apps:write',
  'admin:logs:read',
  'directory:read',
] as const;

export type CorePermission = (typeof CORE_PERMISSIONS)[number];

export const CorePermissionSchema = z.enum(CORE_PERMISSIONS);

/** Namespace of platform administration. Only ever granted to accounts, never to apps. */
export const ADMIN_NAMESPACE = 'admin';

export type AdminPermission = Extract<CorePermission, `${typeof ADMIN_NAMESPACE}:${string}`>;

/** Core permissions an app may request and receive. */
export type DelegableCorePermission = Exclude<CorePermission, AdminPermission>;

/** A permission on an entity type: `<namespace>.<name>:<permission>`. */
export type TypePermission = `${string}.${string}:${string}`;

/** Anything an app may request in its manifest and receive in its tokens. */
export type DelegablePermission = DelegableCorePermission | TypePermission;

export type Permission = CorePermission | TypePermission;

/**
 * A permission a manifest may request on every entity type declaring it: `*:read` is
 * `calendar.event:read`, `drive.item:read`... The core expands it against the types enrolled when
 * it reads the manifest's permissions for scopes (`expandPermissions`): tokens and consents only
 * ever hold concrete type permissions.
 */
export type AnyTypePermission = `*:${string}`;

/** What a manifest may request: delegable permissions, and permissions on every type. */
export type DeclarablePermission = DelegablePermission | AnyTypePermission;

/** The type part of an `AnyTypePermission`: every entity type. */
export const ANY_TYPE = '*';

const SEGMENT = '[a-z][a-z0-9-]*';

/** `<namespace>.<name>`: an entity type id. */
export const ENTITY_TYPE_ID_PATTERN = new RegExp(`^${SEGMENT}\\.${SEGMENT}$`);
/** A permission or operation name within a type. */
export const ENTITY_TYPE_NAME_PATTERN = new RegExp(`^${SEGMENT}$`);
const TYPE_PERMISSION_PATTERN = new RegExp(`^${SEGMENT}\\.${SEGMENT}:${SEGMENT}$`);
const ANY_TYPE_PERMISSION_PATTERN = new RegExp(`^\\*:${SEGMENT}$`);

export function isAdminPermission(permission: string): permission is AdminPermission {
  return permission.startsWith(`${ADMIN_NAMESPACE}:`);
}

export function isCorePermission(value: string): value is CorePermission {
  return (CORE_PERMISSIONS as readonly string[]).includes(value);
}

export function isTypePermission(value: string): value is TypePermission {
  return value.length <= 120 && TYPE_PERMISSION_PATTERN.test(value);
}

export function isPermission(value: string): value is Permission {
  return isCorePermission(value) || isTypePermission(value);
}

export function isDelegablePermission(value: string): value is DelegablePermission {
  return isPermission(value) && !isAdminPermission(value);
}

export function isAnyTypePermission(value: string): value is AnyTypePermission {
  return value.length <= 60 && ANY_TYPE_PERMISSION_PATTERN.test(value);
}

/**
 * The permissions of the platform's own clients: using Artemis, the core's assistant, which
 * reaches everything the account does. An app's manifest never declares one.
 */
export const NATIVE_CLIENT_PERMISSIONS = ['artemis:use'] as const satisfies CorePermission[];

export function isDeclarablePermission(value: string): value is DeclarablePermission {
  if ((NATIVE_CLIENT_PERMISSIONS as readonly string[]).includes(value)) return false;
  return isDelegablePermission(value) || isAnyTypePermission(value);
}

export const TypePermissionSchema = z.string().refine(isTypePermission, {
  message: 'Expected `<namespace>.<name>:<permission>` in lowercase kebab-case',
}) as unknown as z.ZodType<TypePermission, string>;

/** The delegable core permissions. */
export const DELEGABLE_CORE_PERMISSIONS: readonly DelegableCorePermission[] =
  CORE_PERMISSIONS.filter(
    (permission): permission is DelegableCorePermission => !isAdminPermission(permission),
  );

export const DelegablePermissionSchema = z.string().refine(isDelegablePermission, {
  message: 'Expected a delegable core permission or a type permission',
}) as unknown as z.ZodType<DelegablePermission, string>;

export const DeclarablePermissionSchema = z.string().refine(isDeclarablePermission, {
  message: 'Expected a delegable core permission, a type permission or `*:<permission>`',
}) as unknown as z.ZodType<DeclarablePermission, string>;

export const PermissionSchema = z.string().refine(isPermission, {
  message: 'Expected a core permission or a type permission',
}) as unknown as z.ZodType<Permission, string>;

/** Platform administration: the only permissions granted account by account, by an administrator. */
export const ADMIN_PERMISSIONS: readonly AdminPermission[] = CORE_PERMISSIONS.filter(
  (permission): permission is AdminPermission => isAdminPermission(permission),
);

export const AdminPermissionSchema = z.enum(
  ADMIN_PERMISSIONS as [AdminPermission, ...AdminPermission[]],
);

/**
 * Whether an account holds a permission without anyone granting it: its own profile, the
 * directory, and every permission of every type over its own entities. Only administration is
 * granted; which entities of others it reaches is up to sharing.
 */
export function isBaseAccountPermission(permission: string): boolean {
  return isDelegablePermission(permission);
}

/** A type permission: the entity type and the permission within it. */
export function typePermission(type: string, permission: string): TypePermission {
  return `${type}:${permission}` as TypePermission;
}

/** Splits a type permission (`calendar.event:write` → `calendar.event`, `write`). */
export function parseTypePermission(permission: TypePermission): {
  type: string;
  permission: string;
} {
  const separator = permission.lastIndexOf(':');
  return { type: permission.slice(0, separator), permission: permission.slice(separator + 1) };
}

/**
 * The namespace a permission belongs to: a core namespace (`account`, `admin`, `directory`), or
 * the namespace of a type (`calendar` for `calendar.event:write`).
 */
export function permissionNamespace(permission: Permission): string {
  const end = isTypePermission(permission) ? permission.indexOf('.') : permission.indexOf(':');
  return permission.slice(0, end);
}

const SCOPE_SEPARATOR = ' ';

/** Parses an OAuth `scope` string. Unknown values are dropped, duplicates removed. */
export function parseScope(scope: string | null | undefined): Permission[] {
  if (!scope) return [];
  return [...new Set(scope.split(SCOPE_SEPARATOR).filter(isPermission))];
}

export function formatScope(permissions: readonly string[]): string {
  return [...new Set(permissions)].join(SCOPE_SEPARATOR);
}

export function hasPermissions(granted: readonly string[], required: readonly string[]): boolean {
  return required.every((permission) => granted.includes(permission));
}

export function intersectPermissions<T extends string>(
  left: readonly T[],
  right: readonly string[],
): T[] {
  return left.filter((permission) => right.includes(permission));
}

/**
 * Whether a permission a manifest declares covers one granted: itself, or, for `*:<name>`, the
 * permission `<name>` of any type (`*:read` covers `calendar.event:read`).
 */
export function permissionCovers(declared: string, granted: string): boolean {
  if (declared === granted) return true;
  return (
    isAnyTypePermission(declared) &&
    isTypePermission(granted) &&
    parseTypePermission(granted).permission === declared.slice(ANY_TYPE.length + 1)
  );
}

/** Whether one of the declared permissions covers `granted`. */
export function isCoveredBy(granted: string, declared: readonly string[]): boolean {
  return declared.some((permission) => permissionCovers(permission, granted));
}

/** The granted permissions the declared ones cover: what a manifest lets an app keep of a scope. */
export function coveredPermissions<T extends string>(
  granted: readonly T[],
  declared: readonly string[],
): T[] {
  return granted.filter((permission) => isCoveredBy(permission, declared));
}
