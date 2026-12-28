/**
 * Writes the icons as files, for who can't call the functions (an app's `icon.svg`):
 * `pnpm --filter @ismou-workspace/ui icons`. A test fails when a file differs from its function.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { APP_ICON_IDS, appIconSvg } from '../src/brand/app-icons.ts';
import { KINDS, kindIconSvg } from '../src/brand/kind-icons.ts';

async function write(folder: string, files: (readonly [string, string])[]) {
  const directory = new URL(`../src/brand/${folder}/`, import.meta.url);
  await mkdir(directory, { recursive: true });
  for (const [name, svg] of files) await writeFile(new URL(`${name}.svg`, directory), `${svg}\n`);
}

await write(
  'icons',
  APP_ICON_IDS.map((id) => [id, appIconSvg(id)]),
);
await write(
  'kinds',
  KINDS.map((kind) => [kind, kindIconSvg(kind)]),
);
