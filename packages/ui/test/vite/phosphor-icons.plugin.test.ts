import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { iconImports, phosphorIcons } from '../../src/vite/phosphor-icons.plugin.ts';

function transform(code: string, id = '/app/src/page.tsx') {
  const plugin = phosphorIcons();
  const hook = plugin.transform;
  const handler = typeof hook === 'function' ? hook : hook?.handler;
  // biome-ignore lint/suspicious/noExplicitAny: the hook uses neither its `this` nor its options.
  const result = handler?.call({} as any, code, id, {} as any);
  return result && typeof result === 'object' && 'code' in result ? result.code : result;
}

/** The optimiser's settings the plugin gives in development. */
function optimizeDeps() {
  const hook = phosphorIcons().config;
  const handler = typeof hook === 'function' ? hook : hook?.handler;
  // biome-ignore lint/suspicious/noExplicitAny: the config hook takes no arguments it reads.
  const settings = handler?.call({} as any, {} as any, {} as any) as {
    optimizeDeps: {
      exclude: string[];
      rolldownOptions: {
        plugins: {
          name: string;
          load: (id: string) => Promise<{ code: string } | null>;
        }[];
      };
    };
  };
  return settings.optimizeDeps;
}

let directory: string | undefined;
afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

describe('phosphorIcons', () => {
  it('imports each icon from its own module, on the same line', () => {
    const code = "import { FolderIcon, XIcon as Close } from '@phosphor-icons/react';\nrender();";

    expect(transform(code)).toBe(
      "import { FolderIcon as FolderIcon } from '@phosphor-icons/react/dist/csr/Folder'; " +
        "import { XIcon as Close } from '@phosphor-icons/react/dist/csr/X';\nrender();",
    );
  });

  it('keeps an import naming something it does not know', () => {
    const code = "import { FolderIcon, NotAnIcon } from '@phosphor-icons/react';";

    expect(transform(code)).toBeNull();
  });

  it('leaves dependencies alone to the optimiser, and runs in development only', () => {
    const code = "import { FolderIcon } from '@phosphor-icons/react';";

    expect(transform(code, '/app/node_modules/lib/index.js')).toBeNull();
    expect(phosphorIcons().apply).toBe('serve');
  });

  it('rewrites the barrel imports of the dependencies the optimiser pre-bundles', () => {
    const code = 'import { FolderIcon } from "@phosphor-icons/react";\nexport { FolderIcon };';

    expect(iconImports(code)).toBe(
      "import { FolderIcon as FolderIcon } from '@phosphor-icons/react/dist/csr/Folder';\nexport { FolderIcon };",
    );
    expect(iconImports('export const answer = 42;')).toBeNull();
  });

  it('gives the optimiser the icon imports for dependencies, not the barrel', async () => {
    const { exclude, rolldownOptions } = optimizeDeps();
    expect(exclude).toEqual(['@phosphor-icons/react']);

    directory = await mkdtemp(join(tmpdir(), 'phosphor-plugin-'));
    const module = join(directory, 'index.js');
    await writeFile(module, 'import { FolderIcon } from "@phosphor-icons/react";\n');
    const [plugin] = rolldownOptions.plugins;
    const loaded = await plugin?.load(module);

    expect(loaded?.code).toBe(
      "import { FolderIcon as FolderIcon } from '@phosphor-icons/react/dist/csr/Folder';\n",
    );
    // Virtual modules and other kinds of file are left to the optimiser.
    expect(await plugin?.load('\0virtual.js')).toBeNull();
    expect(await plugin?.load(join(directory, 'style.css'))).toBeNull();
    // Writes and reads a file: under the whole suite's load, the default timeout is too short.
  }, 20_000);
});
