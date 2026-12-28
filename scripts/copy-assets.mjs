#!/usr/bin/env node
/**
 * Copies what TypeScript doesn't compile (styles, pictures, JSON) from a package's `src/` to its
 * `dist/`, at the same paths: the compiled modules import them there.
 *
 * Usage (from a package): node ../../scripts/copy-assets.mjs
 */
import { cp } from 'node:fs/promises';
import { extname } from 'node:path';

const COMPILED = new Set(['.ts', '.tsx']);

await cp('src', 'dist', {
  recursive: true,
  filter: (source) => !COMPILED.has(extname(source)) || source.endsWith('.d.ts'),
});
