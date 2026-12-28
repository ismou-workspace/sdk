import { parseColour } from './colour.ts';
import { describe, drawn } from './dom.ts';
import type { Fault } from './fault.ts';

/**
 * Outside = inside + margin: each rounded surface against the one that holds it, corner by corner.
 * A pill past the curve is free, as are a text area and a bubble. What follows no formula is marked
 * `data-free-corners` (an icon, a face, a dot, a spinner); `data-page` is the page itself, which
 * holds nothing as a surface does.
 */
export function auditRadii(root: Element = document.body): Fault[] {
  const faults: Fault[] = [];
  const known = new Map<Element, Surface | null>();
  const surfaceOf = (element: Element) => {
    let found = known.get(element);
    if (found === undefined) {
      found = surface(element as HTMLElement);
      known.set(element, found);
    }
    return found;
  };

  for (const element of drawn(root)) {
    if (element.matches('[data-free-corners], [data-page]')) continue;
    const inner = surfaceOf(element);
    if (!inner || inner.box.width / inner.zoom <= 24) continue;
    let holder = element.parentElement;
    let outer: Surface | null = null;
    while (holder && root.contains(holder) && !holder.matches('[data-page]')) {
      outer = surfaceOf(holder);
      if (outer) break;
      holder = holder.parentElement;
    }
    if (!outer) continue;
    const free = inner.pill || element.matches('textarea, [data-bubble]');
    const fault = corner(inner, outer, free);
    if (fault) faults.push({ rule: 'radius', element: describe(element), ...fault });
  }
  return faults;
}

interface Surface {
  box: DOMRect;
  /** Top left, top right, bottom left, bottom right, as drawn. */
  radii: number[];
  zoom: number;
  pill: boolean;
}

const CORNERS = [
  ['Top', 'Left'],
  ['Top', 'Right'],
  ['Bottom', 'Left'],
  ['Bottom', 'Right'],
] as const;

/** A box with something painted and at least one corner: what a curve can be measured against. */
function surface(element: HTMLElement): Surface | null {
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  if (box.width <= 3 || box.height <= 3) return null;
  const painted =
    element.tagName === 'IMG' ||
    style.backgroundImage !== 'none' ||
    parseColour(style.backgroundColor).a > 0 ||
    (Number.parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none');
  if (!painted) return null;
  const zoom = element.offsetWidth ? box.width / element.offsetWidth : 1;
  const radii = CORNERS.map(([y, x]) => {
    const value = style[`border${y}${x}Radius`];
    const length = Number.parseFloat(value);
    const drawnAs = value.includes('%') ? (length / 100) * box.width : length * zoom;
    return Math.min(drawnAs, box.width / 2, box.height / 2);
  });
  if (!radii.some((radius) => radius > 2)) return null;
  return { box, radii, zoom, pill: (radii[0] ?? 0) >= Math.min(box.width, box.height) / 2 - 1 };
}

function corner(inner: Surface, outer: Surface, free: boolean) {
  for (const [index, [y, x]] of CORNERS.entries()) {
    const side = (name: string) => name.toLowerCase() as 'top' | 'left' | 'right' | 'bottom';
    const gx = Math.abs(inner.box[side(x)] - outer.box[side(x)]) / inner.zoom;
    const gy = Math.abs(inner.box[side(y)] - outer.box[side(y)]) / inner.zoom;
    const R = (outer.radii[index] ?? 0) / inner.zoom;
    const r = (inner.radii[index] ?? 0) / inner.zoom;
    const gap = Math.max(gx, gy);
    // Square outside, flush with the same curve, or a square corner in a corner.
    if (R < 3 || (gap < 1.6 && r <= R + 0.6) || (Math.min(gx, gy) < 1.6 && r < 1)) continue;
    // Past the curve, nothing to follow.
    if (free ? gap >= R - 0.6 : gap > R + 1) continue;
    // Unequal margins deep in a corner: the curves can't be parallel, and none is asked.
    if (Math.abs(gx - gy) > 2 && gap > R * 0.75) return undefined;
    if (Math.abs(R - gap - r) > 1.1) {
      return {
        expected: `${y} ${x}: ${Math.round(R - gap)} in ${Math.round(R)} at ${Math.round(gap)}`,
        found: `${Math.round(r)}`,
      };
    }
  }
  return undefined;
}
