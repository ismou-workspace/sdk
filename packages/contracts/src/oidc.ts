import { z } from 'zod';
import { AccountPreferencesSchema } from './preferences.ts';

/**
 * OpenID Connect profile of the core. Protocol mechanics belong to `oidc-provider` (core)
 * and `openid-client` (apps); this file only fixes what both sides must agree on.
 */

/** Scope every app requests in addition to its permissions. */
export const OPENID_SCOPE = 'openid';

/** The ID token claim saying the account administers the platform's apps. */
export const APP_ADMINISTRATOR_CLAIM = 'ismou_app_administrator';

/** The ID token claim holding the account's preferences but its language, which is `locale`. */
export const PREFERENCES_CLAIM = 'ismou_preferences';

/**
 * Claims identifying the signed-in account, always present in ID tokens.
 * The avatar travels as `picture` (standard claim: public URL of an uploaded image) or
 * `avatar_seed` (seed of a generated avatar); exactly one of them is set.
 */
export const AccountClaimsSchema = z.object({
  sub: z.uuidv4(),
  email: z.email(),
  name: z.string().min(1),
  picture: z.url().optional(),
  avatar_seed: z.uuidv4().optional(),
  /** The account's language (`AccountPreferences`): a standard OIDC claim. */
  locale: z.string().optional(),
  [PREFERENCES_CLAIM]: AccountPreferencesSchema.omit({ locale: true }).optional(),
  /**
   * Whether the account administers the platform's apps (it holds `admin:apps:write` in the
   * core). Not a permission granted to the app: what the app lets it configure about itself.
   */
  [APP_ADMINISTRATOR_CLAIM]: z.boolean().optional(),
});

export type AccountClaims = z.infer<typeof AccountClaimsSchema>;

export const ACCOUNT_CLAIM_NAMES = [
  'email',
  'name',
  'picture',
  'avatar_seed',
  'locale',
  PREFERENCES_CLAIM,
  APP_ADMINISTRATOR_CLAIM,
] as const;
