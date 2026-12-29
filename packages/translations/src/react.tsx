import { DEFAULT_LOCALE, LOCALES, type Locale } from '@ismou-workspace/contracts';
import * as React from 'react';
import { type LocaleMessages, type MessageTree, resolveMessages } from './messages.ts';
import { type SharedMessages, sharedEn } from './shared/en.ts';
import { sharedFr } from './shared/fr.ts';
import { formatLocale } from './translator.ts';

/*
 * Texts in React: the language comes from a `LocaleProvider` (the account's preference), and
 * each app reads its texts merged over the shared ones with the hook `createMessagesHook` makes.
 */

const LocaleContext = React.createContext<Locale | undefined>(undefined);

/** Speaks `locale` to everything inside it, and tells the page (`<html lang>`) where there is one. */
export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    // A native client (React Native) has no document.
    if (typeof document !== 'undefined') document.documentElement.lang = locale;
  }, [locale]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** The language spoken here: English outside any `LocaleProvider`. */
export function useLocale(): Locale {
  return React.useContext(LocaleContext) ?? DEFAULT_LOCALE;
}

/**
 * The locale to give `Intl` for dates and times: English reads day first, on 24 hours. Every date
 * in the platform and the apps goes through it, so the texts' `en` stays what it is.
 */
export function useFormatLocale(): string {
  return formatLocale(useLocale());
}

const shared = resolveMessages<SharedMessages>({ en: sharedEn, fr: sharedFr });

/** The shared texts in the language spoken here: for packages (the design system, the app kit). */
export function useSharedMessages(): SharedMessages {
  return shared[useLocale()];
}

/** An app's texts may not take the shared namespaces' names (`common`, `ui`). */
type AppMessages = MessageTree & { readonly [K in keyof SharedMessages]?: never };

/**
 * The hook of an app's texts: its own (`web/src/translations`), merged over the shared ones, in
 * the language spoken here, English for anything not translated.
 *
 * ```ts
 * // web/src/translations/index.ts
 * export const useMessages = createMessagesHook({ en, fr });
 * // anywhere in the app
 * const t = useMessages();
 * t.common.cancel; t.drive.itemCount(3);
 * ```
 */
export function createMessagesHook<T extends AppMessages>(messages: LocaleMessages<T>) {
  const own = resolveMessages(messages);
  const merged = Object.fromEntries(
    LOCALES.map((locale) => [locale, { ...shared[locale], ...own[locale] }]),
  ) as Record<Locale, SharedMessages & T>;
  return function useMessages(): SharedMessages & T {
    return merged[useLocale()];
  };
}
