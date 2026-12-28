import type {
  ActivityAction,
  ComputedShareLevel,
  CorePermission,
  EntityName,
} from '@ismou-workspace/contracts';

export { DEFAULT_LOCALE, LOCALES, type Locale } from '@ismou-workspace/contracts';

export interface EntityTranslation {
  singular: string;
  plural: string;
}

export interface PermissionTranslation {
  label: string;
  description: string;
}

export interface ShareLevelTranslation {
  label: string;
  /** What the level allows, in a few words. */
  description: string;
}

/** The core's permission namespaces (types bring their own names, in their definitions). */
export type CorePermissionNamespace = CorePermission extends `${infer Namespace}:${string}`
  ? Namespace
  : never;

/**
 * The permissions an app may request on every entity type (`*:read`): those most types have by
 * name, and a sentence for any other.
 */
export interface AnyTypePermissionTranslation {
  /** The heading they are grouped under. */
  heading: string;
  read: PermissionTranslation;
  write: PermissionTranslation;
  share: PermissionTranslation;
  /** Any other permission, by its name (`delete-occurrence`). */
  other: (name: string) => PermissionTranslation;
}

/** Every level a share dialog shows: the three a share grants, a custom one, and the owner. */
export type ShareDialogLevel = ComputedShareLevel | 'custom' | 'owner';

/**
 * Typed against the contracts: adding an entity or a core permission fails compilation until
 * every locale translates it. Type permissions are translated by their types.
 */
export interface Dictionary {
  entities: Record<EntityName, EntityTranslation>;
  permissions: Record<CorePermission, PermissionTranslation>;
  /** Permissions on every entity type, as manifests request them (`*:read`). */
  anyTypePermissions: AnyTypePermissionTranslation;
  /** Headings used when core permissions are grouped by namespace. */
  permissionNamespaces: Record<CorePermissionNamespace, string>;
  /** Levels of a share (share dialogs). */
  shareLevels: Record<ShareDialogLevel, ShareLevelTranslation>;
  /** What happened, as the activity log shows it (who did it is shown next to it). */
  activityActions: Record<ActivityAction, string>;
}
