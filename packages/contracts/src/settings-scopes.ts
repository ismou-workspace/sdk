import { z } from 'zod';

/** Whose settings an app describes: an account's own, or the server's for an administrator. */
export const SETTINGS_SCOPES = ['account', 'administration'] as const;
export const SettingsScopeSchema = z.enum(SETTINGS_SCOPES);
export type SettingsScope = z.infer<typeof SettingsScopeSchema>;
