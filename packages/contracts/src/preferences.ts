import { z } from 'zod';

/** The languages of the platform. Texts missing in one fall back to English. */
export const LOCALES = ['en', 'fr'] as const;
export const LocaleSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof LocaleSchema>;

/** A new account's language, and every text's fallback. */
export const DEFAULT_LOCALE: Locale = 'en';

export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/**
 * How an account wants the platform to look and speak, in every app. Apps receive them in the
 * account's ID token claims (`locale`), refreshed with it.
 */
export const AccountPreferencesSchema = z.object({
  locale: LocaleSchema,
});

export type AccountPreferences = z.infer<typeof AccountPreferencesSchema>;
