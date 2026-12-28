import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Pending OIDC authorization requests, consumed once by the callback. */
export const appSignInAttempts = sqliteTable('app_sign_in_attempts', {
  state: text().primaryKey(),
  codeVerifier: text().notNull(),
  returnPath: text().notNull(),
  expiresAt: integer({ mode: 'timestamp_ms' }).notNull(),
});
