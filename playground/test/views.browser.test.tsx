import { Wall } from '@ismou-workspace/ui';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { WALL } from '../src/samples-views.tsx';
import '../src/styles.css';

/** The tiles of the wall as laid out in the window, row by row. */
async function rows() {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const items = [...WALL, ...WALL.map((item) => ({ ...item, id: `${item.id}-again` }))];
  flushSync(() => root.render(<Wall items={items} />));
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  const wall = host.querySelector('ul') as HTMLElement;
  const width = wall.getBoundingClientRect().width;
  const found = new Map<number, DOMRect[]>();
  for (const tile of wall.children) {
    const box = tile.getBoundingClientRect();
    const top = Math.round(box.top);
    found.set(top, [...(found.get(top) ?? []), box]);
  }
  flushSync(() => root.unmount());
  host.remove();
  return { width, rows: [...found.values()] };
}

describe.each([
  { width: 1280, gap: 8 },
  { width: 360, gap: 4 },
])('the wall at $width', ({ width, gap }) => {
  it('fills every row, the last one too', async () => {
    await page.viewport(width, 800);
    const wall = await rows();
    expect(wall.rows.length).toBeGreaterThan(1);
    for (const row of wall.rows) {
      const used = row.reduce((sum, box) => sum + box.width, gap * (row.length - 1));
      expect(Math.abs(used - wall.width)).toBeLessThan(1.5);
    }
  });
});
