import type {
  Avatar,
  DelegablePermission,
  Locale,
  NotificationLevel,
} from '@ismou-workspace/contracts';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Server-side app sessions: the browser only holds an opaque token whose hash is the id. */
export const appSessions = sqliteTable(
  'app_sessions',
  {
    tokenHash: text().primaryKey(),
    accountId: text().notNull(),
    accountEmail: text().notNull(),
    accountName: text().notNull(),
    /** As the ID token carried it (`picture` or `avatar_seed`), refreshed with it. */
    accountAvatar: text({ mode: 'json' }).$type<Avatar>().notNull(),
    /** `AccountPreferences`, as the ID token says them: here and in the three below. */
    accountLocale: text().$type<Locale>().notNull().default('en'),
    compactRows: integer({ mode: 'boolean' }).notNull().default(false),
    reducedMotion: integer({ mode: 'boolean' }).notNull().default(false),
    notificationLevel: text().$type<NotificationLevel>().notNull().default('important'),
    /** Whether the account administers the platform's apps, as the ID token says. */
    administrator: integer({ mode: 'boolean' }).notNull().default(false),
    permissions: text({ mode: 'json' }).$type<DelegablePermission[]>().notNull(),
    idToken: text().notNull(),
    /** The core's OIDC session (`sid`): back-channel logout ends the app sessions it holds. */
    sid: text().notNull(),
    accessToken: text().notNull(),
    refreshToken: text(),
    accessTokenExpiresAt: integer({ mode: 'timestamp_ms' }).notNull(),
    expiresAt: integer({ mode: 'timestamp_ms' }).notNull(),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('app_sessions_expires_at_index').on(table.expiresAt),
    index('app_sessions_sid_index').on(table.sid),
  ],
);
