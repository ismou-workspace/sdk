export {
  type AnyTypePermissionTranslation,
  type CorePermissionNamespace,
  DEFAULT_LOCALE,
  type Dictionary,
  type EntityTranslation,
  LOCALES,
  type Locale,
  type PermissionTranslation,
  type ShareDialogLevel,
  type ShareLevelTranslation,
} from './dictionary.ts';
export {
  capitalize,
  LOCALE_NAMES,
  type LocaleMessages,
  type Message,
  type MessageFunction,
  type MessageTree,
  resolveMessages,
  type Translation,
  translate,
  untranslated,
} from './messages.ts';
export { type SharedMessages, sharedEn } from './shared/en.ts';
export { sharedFr } from './shared/fr.ts';
export {
  createTranslator,
  detectLocale,
  formatLocale,
  isLocale,
  type Translator,
} from './translator.ts';
