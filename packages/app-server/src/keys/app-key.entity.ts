import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { JWK } from 'jose';

/**
 * The app's signing key (ES256), generated on its first start: its client authentication
 * (`private_key_jwt`). Only its public part ever leaves the app, in the manifest. One row.
 */
export const appKeys = sqliteTable('app_keys', {
  kid: text().primaryKey(),
  privateJwk: text({ mode: 'json' }).$type<JWK>().notNull(),
  createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
});
