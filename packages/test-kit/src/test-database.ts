import SQLite from 'better-sqlite3';
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from 'drizzle-kit/api';
import { drizzle } from 'drizzle-orm/better-sqlite3';

/**
 * In-memory database holding `tables`, created by drizzle-kit exactly like an app migration.
 * For packages that contribute tables but own no migrations folder.
 */
export async function createTestDatabase<Tables extends Record<string, unknown>>(tables: Tables) {
  const [empty, current] = await Promise.all([
    generateSQLiteDrizzleJson({}, undefined, 'snake_case'),
    generateSQLiteDrizzleJson(tables, undefined, 'snake_case'),
  ]);
  const client = new SQLite(':memory:');
  for (const statement of await generateSQLiteMigration(empty, current)) client.exec(statement);
  return drizzle({ client, schema: tables, casing: 'snake_case' });
}
