import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { page } from 'vitest/browser';
import { Home } from '../src/catalogue/home.tsx';
import { ENTRIES } from '../src/catalogue/registry.ts';
import { Screen } from '../src/catalogue/screen.tsx';
import { TEMPLATES } from '../src/catalogue/templates.tsx';
import { TokensPage } from '../src/catalogue/tokens-page.tsx';
import { measure } from './measure.tsx';

let said: MockInstance[];

beforeEach(() => {
  // What a test leaves in the console is a failure.
  said = (['error', 'warn', 'log', 'info'] as const).map((level) => vi.spyOn(console, level));
});

afterEach(() => vi.restoreAllMocks());

const PAGES = [
  { name: '/', render: () => <Home entries={ENTRIES} /> },
  { name: '/tokens', render: () => <TokensPage /> },
  ...TEMPLATES.map(({ id, render }) => ({ name: `/templates/${id}`, render })),
  ...ENTRIES.flatMap((entry) =>
    entry.states.map((state) => ({
      name: `/${entry.id}/${state.id}`,
      render: () => <Screen entry={entry} state={state} />,
    })),
  ),
];

describe.each([
  { width: 1280, height: 800 },
  { width: 360, height: 740 },
])('the catalogue at $width × $height', ({ width, height }) => {
  it.each(PAGES)('$name holds to the rules, in silence', async ({ render }) => {
    await page.viewport(width, height);
    expect(await measure(render())).toEqual([]);
    expect(said.flatMap((spy) => spy.mock.calls)).toEqual([]);
  });
});

describe('the catalogue', () => {
  it('gives every page and state an address of its own', () => {
    const ids = ENTRIES.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of ENTRIES) {
      expect(new Set(entry.states.map((state) => state.id)).size).toBe(entry.states.length);
    }
  });
});
