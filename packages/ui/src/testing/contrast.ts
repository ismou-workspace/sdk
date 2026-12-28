import { backgrounds, contrast, gradientColours, over, parseColour, type Rgba } from './colour.ts';
import { describe, drawn, ownText } from './dom.ts';
import type { Fault } from './fault.ts';

/** The fields that show what is written in them: a box, a switch or a slider shows no text. */
const WRITTEN_IN =
  'input:not([type="hidden"], [type="checkbox"], [type="radio"], [type="range"], [type="file"]), textarea';

/**
 * Text holds 4.5 against what is behind it, 3 from 24 px. The box of a field, a check or a switch,
 * marked `data-boundary`, holds 3 against the surface around it, by its border, its ring or its
 * fill. What is disabled is excused, as is what lies on a picture.
 */
export function auditContrast(root: Element = document.body): Fault[] {
  const faults: Fault[] = [];
  for (const element of drawn(root)) {
    if (element.closest(':disabled, [aria-disabled="true"]')) continue;
    const style = getComputedStyle(element);
    if (element.hasAttribute('data-boundary')) {
      const around = element.parentElement ? backgrounds(element.parentElement) : undefined;
      if (around) {
        const ratio = Math.min(...around.map((behind) => boundary(style, behind)));
        if (ratio < 3) faults.push(fault(element, 'a boundary at 3', ratio));
      }
    }
    const written = ownText(element) || element.matches(WRITTEN_IN);
    if (!written) continue;
    const behind = backgrounds(element);
    if (!behind) continue;
    const colour = parseColour(style.color);
    const ratio = Math.min(...behind.map((under) => contrast(over(colour, under), under)));
    const needed = Number.parseFloat(style.fontSize) >= 24 ? 3 : 4.5;
    if (ratio < needed) faults.push(fault(element, `text at ${needed}`, ratio));
  }
  return faults;
}

function boundary(style: CSSStyleDeclaration, behind: Rgba): number {
  const colours = [parseColour(style.backgroundColor), ...gradientColours(style.boxShadow)];
  if (Number.parseFloat(style.borderTopWidth) > 0) colours.push(parseColour(style.borderTopColor));
  return Math.max(...colours.map((colour) => contrast(over(colour, behind), behind)));
}

function fault(element: Element, expected: string, ratio: number): Fault {
  return { rule: 'contrast', element: describe(element), expected, found: ratio.toFixed(2) };
}
