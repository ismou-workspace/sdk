import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Under jsdom, `import.meta.url` is no file URL: the test file's own folder is.
const SOURCES = resolve(import.meta.dirname, '../../src');

/**
 * A solid near-black background (the ink as a surface): `bg-foreground`, `bg-black`, with any
 * variant before it, but not a translucent one (`bg-foreground/60`, a scrim over a picture).
 */
const SOLID_DARK_BACKGROUND = /(?<![\w-])bg-(?:foreground|black)(?![\w/-])/g;

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return sourceFiles(path);
      return /\.(tsx?|css)$/.test(entry.name) ? [path] : [];
    }),
  );
  return files.flat();
}

describe('the design system', () => {
  it('never paints a surface with the ink: what is chosen is raised or tinted, never dark', async () => {
    const offenders: string[] = [];
    for (const file of await sourceFiles(SOURCES)) {
      const text = await readFile(file, 'utf8');
      for (const match of text.matchAll(SOLID_DARK_BACKGROUND)) {
        offenders.push(`${file}: ${match[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
