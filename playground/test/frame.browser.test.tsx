import { Bar, BarZone, Results } from '@ismou-workspace/ui';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { RESULTS } from '../src/samples-frame.ts';
import '../src/styles.css';

const nothing = () => {};

/** Where the bar lies, laid out in the window. */
async function barRectangle(content: ReactNode) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  flushSync(() => root.render(content));
  await document.fonts.ready;
  // Her eyes blink for ever; the rest ends.
  await Promise.all(
    document
      .getAnimations()
      .filter((animation) => animation.effect?.getTiming().iterations !== Number.POSITIVE_INFINITY)
      .map((animation) => animation.finished),
  );
  const box = host.querySelector('form')?.getBoundingClientRect();
  flushSync(() => root.unmount());
  host.remove();
  return box && { x: box.x, y: box.y, width: box.width, height: box.height };
}

const bar = (value: string) => (
  <Bar
    value={value}
    onValueChange={nothing}
    onSubmit={nothing}
    add={{ label: 'Add', onAct: nothing }}
  />
);

describe.each([
  { width: 1280, height: 800 },
  { width: 360, height: 740 },
])('the bar at $width × $height', ({ width, height }) => {
  it('has one rectangle, closed and open', async () => {
    await page.viewport(width, height);
    const closed = await barRectangle(<BarZone>{bar('')}</BarZone>);
    const open = await barRectangle(
      <BarZone
        above={
          <Results query="ch" groups={RESULTS} selected={0} onOpen={nothing} onAsk={nothing} />
        }
      >
        {bar('ch')}
      </BarZone>,
    );
    expect(open).toEqual(closed);
    expect(closed).toEqual({
      x: width <= 700 ? 8 : (width - 680) / 2,
      y: height - (width <= 700 ? 8 : 20) - 56,
      width: width <= 700 ? width - 16 : 680,
      height: 56,
    });
  });
});
