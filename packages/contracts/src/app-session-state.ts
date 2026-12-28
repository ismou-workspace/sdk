import { z } from 'zod';
import { AppManifestSchema } from './app-protocol.ts';
import { AccountSchema } from './entities/account.entity.ts';
import { DelegablePermissionSchema } from './permissions.ts';
import { AccountPreferencesSchema } from './preferences.ts';

/** What an app web client learns about its own state (`APP_PROTOCOL_PATHS.session`). */
export const AppSessionStateSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('unenrolled'),
    /** What an administrator pastes into the core to enroll the app. */
    manifest: AppManifestSchema,
    /** Where the administrator enrolls it. */
    coreUrl: z.url(),
  }),
  z.object({
    status: z.literal('unauthenticated'),
    signInUrl: z.string().min(1),
  }),
  z.object({
    status: z.literal('authenticated'),
    /** This app's manifest id. */
    appId: z.string().min(1),
    account: AccountSchema,
    /** Permissions granted to this app for this account. */
    permissions: z.array(DelegablePermissionSchema),
    /** How the account wants the app to speak. */
    preferences: AccountPreferencesSchema,
    /**
     * Whether the account administers the platform's apps (`admin:apps:write` in the core): the
     * app shows it its own settings.
     */
    administrator: z.boolean(),
    coreUrl: z.url(),
  }),
]);

export type AppSessionState = z.infer<typeof AppSessionStateSchema>;

export const SignOutResponseSchema = z.object({
  redirectTo: z.url(),
});

export type SignOutResponse = z.infer<typeof SignOutResponseSchema>;
