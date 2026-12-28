import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { __unstable__loadDesignSystem } from 'tailwindcss';
import { beforeAll, describe, expect, it } from 'vitest';
import { cn } from '../../src/lib/cn.ts';

// Under jsdom, `import.meta.url` is no file URL: the test file's own folder is.
const HERE = import.meta.dirname;
const SOURCES = resolve(HERE, '../../src');
const PLAYGROUND = resolve(HERE, '../../../../playground/src');
const require = createRequire(join(HERE, 'x'));

/** The folders and files the design system replaces, until they are deleted. */
const NOT_OF_THE_SYSTEM =
  /^(components|layout|markdown|charts|diagram|mascot)\/|^brand\/[\w-]+\.tsx$/;

/** What starts like a utility, or carries a variant. Anything else is not a class. */
const UTILITY =
  /^(?:[^\s:'"]+:)*!?-?(?:bg|text|border|rounded|shadow|inset-shadow|drop-shadow|blur|font|tracking|leading|ease|animate|duration|ring|outline|fill|stroke|z|max-w|min-w|max-h|min-h|w|h|size|p[xytrbl]?|m[xytrbl]?|gap|grid|flex|top|left|right|bottom|inset|translate|scale|rotate|opacity|overflow|items|justify|self|col|row|line-clamp|aspect|object|whitespace|select|pointer-events|transition|shrink|grow|basis|decoration|underline-offset|vt|light)-[\w[(]/;
const VARIANT = /^(?:phone|desk|narrow|mid|compact|hover|hoverable|focus-visible|sm|md|lg|xl|2xl):/;

/** Names the system has, written around it. */
const AROUND = [
  // A colour, a size, a radius or a shadow made up on the spot.
  /(?:^|:)!?(?:bg|text|border|rounded(?:-[a-z]{1,2})?|shadow|font|tracking|drop-shadow|blur|ease|fill|stroke|outline|ring)-\[(?!var\()/,
  // A depth or a duration by its number.
  /(?:^|:)(?:z|duration)-\d/,
];

function tokens(source: string): string[] {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    // A page of the catalogue is named after its component: `text-area` is no class there.
    .replace(/\bid: '[\w-]+'/g, '');
  return [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)]
    .flatMap(([, a, b, c]) => (a ?? b ?? c?.replace(/\$\{[^}]*\}/g, ' ') ?? '').split(/\s+/))
    .filter((token) => !/[=;<>]|\/\//.test(token) || token.includes('['))
    .filter((token) => UTILITY.test(token) || VARIANT.test(token));
}

let compile: (classes: string[]) => (string | null)[];

beforeAll(async () => {
  const styles = join(SOURCES, 'styles.css');
  const system = await __unstable__loadDesignSystem(await readFile(styles, 'utf8'), {
    base: SOURCES,
    loadStylesheet: async (id, base) => {
      // The font's stylesheet declares no class.
      if (id.startsWith('@fontsource')) return { path: id, base, content: '' };
      const path = id === 'tailwindcss' ? require.resolve('tailwindcss/index.css') : join(base, id);
      return { path, base: dirname(path), content: await readFile(path, 'utf8') };
    },
  });
  compile = (classes) => system.candidatesToCss(classes);
});

/** The classes of a source that the system doesn't have. */
function foreign(source: string): string[] {
  const found = [...new Set(tokens(source))];
  const css = compile(found);
  return found.filter((token, i) => css[i] === null || AROUND.some((rule) => rule.test(token)));
}

async function files(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { recursive: true }).catch(() => [] as string[]);
  return entries.filter((path) => path.endsWith('.tsx'));
}

describe('a class outside the system', () => {
  it('is refused: Tailwind’s own scales are gone', () => {
    const source = `<div className="bg-red-500 text-sm rounded-lg shadow-md sm:flex font-semibold" />`;
    expect(foreign(source)).toEqual([
      'bg-red-500',
      'text-sm',
      'rounded-lg',
      'shadow-md',
      'sm:flex',
      'font-semibold',
    ]);
  });

  it('is refused when made up on the spot', () => {
    const source = `cn('text-[13px]', 'bg-[#ff0000]', 'phone:rounded-t-[9px]', 'z-10', 'duration-200')`;
    expect(foreign(source)).toHaveLength(5);
  });

  it('leaves the system’s own alone', () => {
    const source = `cn('bg-tint-soft text-ink-soft rounded-box shadow-float z-menu z-local-2 hit',
      'phone:text-display-phone hoverable:bg-veil animate-rise ease-move duration-quick light-page',
      'w-[min(680px,100%)] rounded-[var(--radius)] compact:h-11 vt-bar')`;
    expect(foreign(source)).toEqual([]);
  });

  it('is in no component and no playground page', async () => {
    const offenders: string[] = [];
    for (const root of [SOURCES, PLAYGROUND]) {
      for (const path of await files(root)) {
        if (root === SOURCES && NOT_OF_THE_SYSTEM.test(path)) continue;
        const source = await readFile(join(root, path), 'utf8');
        offenders.push(...foreign(source).map((token) => `${path}: ${token}`));
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('cn', () => {
  it('knows a size of ours from a colour', () => {
    expect(cn('text-title', 'text-ink')).toBe('text-title text-ink');
    expect(cn('text-small text-title')).toBe('text-title');
    expect(cn('rounded-box rounded-inner')).toBe('rounded-inner');
    expect(cn('shadow-rest shadow-float')).toBe('shadow-float');
    expect(cn('z-bar z-menu')).toBe('z-menu');
  });
});
