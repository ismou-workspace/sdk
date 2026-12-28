/**
 * Someone without a photo: three rows of pills in two tints, no eyes, always the same for one
 * seed. The seed is the account's `avatar.seed`, or the person's name when nothing else is known.
 * No React: servers draw it too.
 */
import type { Tint } from '@ismou-workspace/contracts';
import { DRAWING_COLOURS } from './tints.ts';

const TINT_ORDER = ['blue', 'coral', 'mint', 'butter', 'peach', 'lilac'] as const;
/** How a row's three places are shared between its pills. */
const ROWS = [[3], [1, 2], [2, 1], [1, 1, 1]] as const;

/** A generator of small numbers from the seed: FNV-1a, then stirred at each draw. */
function drawer(seed: string): (below: number) => number {
  let state = 2166136261;
  for (const character of seed) {
    state ^= character.codePointAt(0) ?? 0;
    state = Math.imul(state, 16777619);
  }
  return (below) => {
    state = Math.imul(state ^ (state >>> 15), 2246822507);
    state ^= state >>> 13;
    return (state >>> 0) % below;
  };
}

const colours = (index: number) => DRAWING_COLOURS[TINT_ORDER[index % 6] as Tint];

/** `tint` is the ground's, when someone chose one: the pills stay the seed's. */
export function faceSvg(seed: string, { tint, size }: { tint?: Tint; size?: number } = {}): string {
  const draw = drawer(seed.trim().normalize('NFC'));
  const own = draw(6);
  const main = colours(own).bold;
  const other = colours(own + 1 + draw(5)).bold;
  const ground = tint ? DRAWING_COLOURS[tint].soft : colours(own).soft;
  let pills = '';
  let previous = -1;
  for (let row = 0; row < 3; row++) {
    let shape = draw(4);
    if (shape === previous) shape = (shape + 1) % 4;
    previous = shape;
    const widths: readonly number[] = ROWS[shape] ?? ROWS[0];
    let column = 0;
    widths.forEach((width, index) => {
      const missing = widths.length > 1 && index === draw(4);
      if (!missing) {
        const fill = draw(3) ? main : other;
        const opacity = draw(4) ? 1 : 0.45;
        pills += `<rect x="${14 + column * 25}" y="${14 + row * 25}" width="${width * 25 - 3}" height="22" rx="11" fill="${fill}" opacity="${opacity}"/>`;
      }
      column += width;
    });
  }
  const sized = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${sized}><rect width="100" height="100" fill="${ground}"/>${pills}</svg>`;
}
