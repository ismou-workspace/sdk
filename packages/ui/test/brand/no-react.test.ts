import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SOURCES = join(import.meta.dirname, '../../src');

/** Every module a source loads at run time, through its own files. */
async function loaded(path: string, seen = new Set<string>()): Promise<Set<string>> {
  const source = await readFile(path, 'utf8');
  const imports = source.matchAll(/^(?:import|export)\s+(?!type\s)[^;]*?\bfrom\s+'([^']+)'/gm);
  for (const [, specifier = ''] of imports) {
    if (specifier.startsWith('.')) await loaded(join(dirname(path), specifier), seen);
    else seen.add(specifier);
  }
  return seen;
}

describe('what servers and the phone import', () => {
  it.each(['brand/app-icons.ts', 'brand/kind-icons.ts', 'brand/face.ts'])(
    '%s loads nothing but the mascot',
    async (entry) => {
      const modules = await loaded(join(SOURCES, entry));
      expect([...modules].filter((name) => name !== '@ismou-workspace/mascot')).toEqual([]);
    },
  );
});
