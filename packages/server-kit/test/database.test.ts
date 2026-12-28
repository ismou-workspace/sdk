import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';
import { IN_MEMORY_DATABASE, openDatabase } from '../src/database.ts';

const notes = sqliteTable('notes', { id: text().primaryKey(), title: text().notNull() });

/** A minimal drizzle-kit style migrations folder. */
function createMigrationsFolder() {
  const folder = mkdtempSync(join(tmpdir(), 'ismou-migrations-'));
  mkdirSync(join(folder, 'meta'));
  writeFileSync(
    join(folder, 'meta', '_journal.json'),
    JSON.stringify({
      version: '7',
      dialect: 'sqlite',
      entries: [{ idx: 0, version: '6', when: 1, tag: '0000_init', breakpoints: true }],
    }),
  );
  writeFileSync(
    join(folder, '0000_init.sql'),
    'CREATE TABLE `notes` (`id` text PRIMARY KEY NOT NULL, `title` text NOT NULL);',
  );
  return folder;
}

describe('openDatabase', () => {
  it('applies migrations and exposes a typed Drizzle database', () => {
    const { database, close } = openDatabase({
      path: IN_MEMORY_DATABASE,
      schema: { notes },
      migrationsFolder: createMigrationsFolder(),
    });
    database.insert(notes).values({ id: '1', title: 'Hello' }).run();
    expect(database.select().from(notes).all()).toEqual([{ id: '1', title: 'Hello' }]);
    close();
  });
});
