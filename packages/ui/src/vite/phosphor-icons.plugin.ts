/// <reference types="node" />
// Vite loads its config's dependencies with plain Node (type stripping, no bundling): this
// entry imports nothing but Node and types.
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

const PACKAGE = '@phosphor-icons/react';

/** `import { A, B as C } from '@phosphor-icons/react'`, the types already stripped. */
const BARREL_IMPORT = /import\s*\{([^}]*)\}\s*from\s*["']@phosphor-icons\/react["'];?/g;

/** One line of the package's barrel: `import { Folder as x, FolderIcon as y } from "./csr/Folder.es.js";` */
const BARREL_LINE = /import\s*\{([^}]*)\}\s*from\s*"\.\/((?:csr|lib)\/[^"]+)\.es\.js"/g;

/** A module of dependencies, as the optimiser reads it: plain JavaScript, of any module kind. */
const DEPENDENCY_MODULE = /\.[cm]?js$/;

/** Where each name of the package comes from, as a deep import its `exports` allow. */
function readModulesByName(): Map<string, string> {
  const entry = createRequire(import.meta.url).resolve(PACKAGE);
  const barrel = readFileSync(join(dirname(entry), 'index.es.js'), 'utf8');
  const modules = new Map<string, string>();
  for (const [, names = '', path = ''] of barrel.matchAll(BARREL_LINE)) {
    for (const name of names.split(',')) {
      const exported = name.trim().split(/\s+as\s+/)[0];
      if (exported) modules.set(exported, `${PACKAGE}/dist/${path}`);
    }
  }
  return modules;
}

let modulesByName: Map<string, string> | undefined;

/**
 * The code with its barrel imports turned into each icon's own module, on the same line; `null`
 * when there is nothing to turn.
 */
export function iconImports(code: string): string | null {
  if (!code.includes(PACKAGE)) return null;
  modulesByName ??= readModulesByName();
  const byModule = modulesByName;
  const rewritten = code.replace(BARREL_IMPORT, (whole, specifiers: string) => {
    const imports: string[] = [];
    for (const specifier of specifiers.split(',')) {
      const [imported = '', local = imported] = specifier.trim().split(/\s+as\s+/);
      if (!imported) continue;
      const module = byModule.get(imported);
      // A name the map doesn't know keeps the whole import as it was.
      if (!module) return whole;
      imports.push(`import { ${imported} as ${local} } from '${module}';`);
    }
    // On one line, as the import was: the lines below keep their numbers (source maps).
    return imports.join(' ');
  });
  return rewritten === code ? null : rewritten;
}

/**
 * Serves only the icons a page uses, in development. Phosphor's barrel pre-bundles into one
 * module of every icon in every weight (megabytes the browser downloads and parses on each
 * load): imports of it become imports of each icon's own module. That covers the app's own code
 * (`transform`) and the design system's and the platform's packages, which the optimiser
 * pre-bundles (`rolldownOptions`): left to import the barrel, a page loaded every icon module
 * of it, thousands of requests. Builds tree-shake the barrel already, so they are left alone.
 * Use it in the app's `vite.config.ts` plugins.
 */
export function phosphorIcons(): Plugin {
  return {
    name: 'ismou:phosphor-icons',
    apply: 'serve',
    config: () => ({
      optimizeDeps: {
        exclude: [PACKAGE],
        rolldownOptions: {
          plugins: [
            {
              name: 'ismou:phosphor-icons-dependencies',
              async load(id: string) {
                // A virtual module (`\0…`) has no file to read.
                if (id.startsWith('\0') || !DEPENDENCY_MODULE.test(id)) return null;
                const rewritten = iconImports(await readFile(id, 'utf8'));
                return rewritten === null ? null : { code: rewritten };
              },
            },
          ],
        },
      },
    }),
    transform(code, id) {
      if (id.includes('/node_modules/')) return null;
      const rewritten = iconImports(code);
      return rewritten === null ? null : { code: rewritten, map: null };
    },
  };
}
