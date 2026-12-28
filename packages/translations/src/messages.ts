import { DEFAULT_LOCALE, LOCALES, type Locale } from '@ismou-workspace/contracts';

/*
 * Messages: the texts of an interface, as a tree of plain objects. A leaf is a string, or a
 * function of what the text shows (`(count: number) => …`) for texts with values, plurals
 * included. English is the source: its tree is the type every other language follows, and any
 * text a language leaves out is shown in English.
 */

// biome-ignore lint/suspicious/noExplicitAny: a text of any values; each tree types its own.
export type MessageFunction = (...values: any[]) => string;
export type Message = string | MessageFunction;
export interface MessageTree {
  readonly [key: string]: Message | MessageTree;
}

/** What another language translates of the English tree `T`: anything left out stays English. */
export type Translation<T extends MessageTree> = {
  readonly [K in keyof T]?: T[K] extends MessageTree ? Translation<T[K]> : T[K];
};

/** Every language's texts of one tree: English whole, the others as far as they go. */
export type LocaleMessages<T extends MessageTree> = { en: T } & {
  [L in Exclude<Locale, 'en'>]: Translation<T>;
};

const isTree = (value: unknown): value is MessageTree =>
  typeof value === 'object' && value !== null;

/** `base` with what `translation` translates of it, at every depth. */
export function translate<T extends MessageTree>(base: T, translation: Translation<T>): T {
  const merged: Record<string, Message | MessageTree> = { ...base };
  for (const [key, value] of Object.entries(translation)) {
    if (value === undefined) continue;
    const original = base[key];
    merged[key] = isTree(original) && isTree(value) ? translate(original, value) : value;
  }
  return merged as T;
}

/** Each language's complete texts: its own, English where it has none. */
export function resolveMessages<T extends MessageTree>(
  messages: LocaleMessages<T>,
): Record<Locale, T> {
  const resolved = {} as Record<Locale, T>;
  for (const locale of LOCALES) {
    resolved[locale] =
      locale === DEFAULT_LOCALE
        ? messages.en
        : translate(messages.en, messages[locale as Exclude<Locale, 'en'>]);
  }
  return resolved;
}

/**
 * The paths of the English texts `translation` leaves out ("drive.moveTo"): for a test that
 * keeps a language complete, while the interface falls back to English meanwhile.
 */
export function untranslated<T extends MessageTree>(
  base: T,
  translation: Translation<T>,
  prefix = '',
): string[] {
  return Object.entries(base).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    const translated = (translation as Record<string, unknown>)[key];
    if (translated === undefined) return [path];
    return isTree(value) && isTree(translated)
      ? untranslated(value, translated as Translation<typeof value>, path)
      : [];
  });
}

/** Each language by its own name: how people find theirs in a list, whatever the page speaks. */
export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  en: 'English',
  fr: 'Français',
};

/**
 * `text` starting with a capital, as a title or a label does: dates formatted in French
 * ("décembre 2026", "jeudi 3 décembre") start lowercase, the rest of the text is kept.
 */
export function capitalize(text: string, locale: Locale | string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}
