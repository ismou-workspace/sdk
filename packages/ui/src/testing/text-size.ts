import { describe, drawn, ownText } from './dom.ts';
import type { Fault } from './fault.ts';

/** Nothing under 14 px, but for the three 12 px things marked `data-tiny`. */
export function auditTextSize(root: Element = document.body): Fault[] {
  return drawn(root)
    .filter((element) => ownText(element) || element.matches('input, textarea, select'))
    .flatMap((element) => {
      const size = Number.parseFloat(getComputedStyle(element).fontSize);
      const least = element.closest('[data-tiny]') ? 12 : 14;
      return size < least
        ? [
            {
              rule: 'text-size' as const,
              element: describe(element),
              expected: `${least} at least`,
              found: `${size}`,
            },
          ]
        : [];
    });
}
