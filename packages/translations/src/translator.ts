import {
  ANY_TYPE,
  type AnyTypePermission,
  type CorePermission,
  type EntityName,
  isActivityAction,
  isLocale,
} from '@ismou-workspace/contracts';
import {
  type CorePermissionNamespace,
  DEFAULT_LOCALE,
  type Dictionary,
  type Locale,
  type ShareDialogLevel,
} from './dictionary.ts';
import { en } from './locales/en.ts';
import { fr } from './locales/fr.ts';

const DICTIONARIES: Record<Locale, Dictionary> = { en, fr };

export { isLocale };

/**
 * The locale dates and times are written with: English day first and on 24 hours, as the preview
 * writes them ("Mon 24 Feb, 17:00"). Other languages keep their own. Texts keep `Locale`.
 */
const FORMAT_LOCALES: Readonly<Record<Locale, string>> = { en: 'en-GB', fr: 'fr' };

export function formatLocale(locale: Locale): string {
  return FORMAT_LOCALES[locale];
}

/** Picks the first supported locale from a preference list such as `navigator.languages`. */
export function detectLocale(preferredLanguages: readonly string[]): Locale {
  for (const language of preferredLanguages) {
    const base = language.toLowerCase().split('-')[0] ?? '';
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

export interface Translator {
  readonly locale: Locale;
  entity(name: EntityName, count?: number): string;
  /** A core permission's label (type permissions are labelled by their types). */
  permissionLabel(permission: CorePermission): string;
  permissionDescription(permission: CorePermission): string;
  permissionNamespace(namespace: CorePermissionNamespace): string;
  /** A permission on every entity type (`*:read` → "See entities of every type"). */
  anyTypePermissionLabel(permission: AnyTypePermission): string;
  anyTypePermissionDescription(permission: AnyTypePermission): string;
  /** The heading of the permissions on every type. */
  anyTypeHeading(): string;
  shareLevelLabel(level: ShareDialogLevel): string;
  shareLevelDescription(level: ShareDialogLevel): string;
  /** A known action's label; an action the platform does not know yet is shown as is. */
  activityActionLabel(action: string): string;
}

export function createTranslator(locale: Locale): Translator {
  const dictionary = DICTIONARIES[locale];
  const anyType = (permission: AnyTypePermission) => {
    const name = permission.slice(ANY_TYPE.length + 1);
    const texts = dictionary.anyTypePermissions;
    return name === 'read' || name === 'write' || name === 'share'
      ? texts[name]
      : texts.other(name);
  };
  return {
    locale,
    entity: (name, count = 1) => {
      const { singular, plural } = dictionary.entities[name];
      return count === 1 ? singular : plural;
    },
    permissionLabel: (permission) => dictionary.permissions[permission].label,
    permissionDescription: (permission) => dictionary.permissions[permission].description,
    permissionNamespace: (namespace) => dictionary.permissionNamespaces[namespace],
    anyTypePermissionLabel: (permission) => anyType(permission).label,
    anyTypePermissionDescription: (permission) => anyType(permission).description,
    anyTypeHeading: () => dictionary.anyTypePermissions.heading,
    shareLevelLabel: (level) => dictionary.shareLevels[level].label,
    shareLevelDescription: (level) => dictionary.shareLevels[level].description,
    activityActionLabel: (action) =>
      isActivityAction(action) ? dictionary.activityActions[action] : action,
  };
}
