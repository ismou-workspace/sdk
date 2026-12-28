import type { Entry } from './entry.ts';

const pages = import.meta.glob<Entry>('../pages/**/*.page.tsx', { eager: true, import: 'default' });

/** Every component's page, by name. */
export const ENTRIES: readonly Entry[] = Object.values(pages).sort((a, b) =>
  a.name.localeCompare(b.name),
);
