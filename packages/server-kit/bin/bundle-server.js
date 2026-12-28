#!/usr/bin/env node
/**
 * Bundles an API entry point and everything it imports into a single ESM file.
 * Native addons must stay external: they ship as compiled binaries and are installed in
 * production with `pnpm deploy --prod`. Each app lists its own.
 *
 * Usage: ismou-bundle-server <entry> <outfile> [--external <package>]...
 */
import { parseArgs } from 'node:util';
import { build } from 'esbuild';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { external: { type: 'string', multiple: true, default: [] } },
});
const [entry = 'src/main.ts', outfile = 'dist/server.mjs'] = positionals;

await build({
  entryPoints: [entry],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node26',
  sourcemap: 'linked',
  legalComments: 'none',
  logLevel: 'info',
  external: values.external,
  // Bundled CommonJS dependencies call `require` for Node built-ins, and some read `__dirname`.
  // Imported under names of their own: bundled modules may import
  // `createRequire` themselves (the calendar's recurrence does).
  banner: {
    js: "import { createRequire as __bannerCreateRequire } from 'node:module'; const require = __bannerCreateRequire(import.meta.url); const __dirname = import.meta.dirname; const __filename = import.meta.filename;",
  },
});
