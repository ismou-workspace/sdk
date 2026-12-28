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

/** What reaches the account's devices: what matters, everything, nothing. All is kept and listed. */
export const NOTIFICATION_LEVELS = ['important', 'all', 'none'] as const;
export const NotificationLevelSchema = z.enum(NOTIFICATION_LEVELS);
export type NotificationLevel = z.infer<typeof NotificationLevelSchema>;

/**
 * How an account wants the platform to look and speak, in every app. Apps receive them in the
 * account's ID token claims, refreshed with it.
 */
export const AccountPreferencesSchema = z.object({
  locale: LocaleSchema,
  compactRows: z.boolean(),
  /** On top of the system's own setting, which always counts. */
  reducedMotion: z.boolean(),
  notifications: NotificationLevelSchema,
});

export type AccountPreferences = z.infer<typeof AccountPreferencesSchema>;

export const DEFAULT_PREFERENCES: AccountPreferences = {
  locale: DEFAULT_LOCALE,
  compactRows: false,
  reducedMotion: false,
  notifications: 'important',
};

/** PATCH `CORE_API_PATHS.displayPreferences`: all an app may change of them, from its Display menu. */
export const DisplayPreferencesPatchSchema = z.strictObject({ compactRows: z.boolean() });
export type DisplayPreferencesPatch = z.infer<typeof DisplayPreferencesPatchSchema>;
