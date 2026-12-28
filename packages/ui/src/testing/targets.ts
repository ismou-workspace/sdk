import { describe, drawn } from './dom.ts';
import type { Fault } from './fault.ts';

const CLICKABLE = [
  'a[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
].join();

/**
 * What can be clicked is 44 by 44 under a finger, what its `::after` adds included (the `hit`
 * utility). A link inside a sentence is excused; a control inside a label counts as its label.
 */
export function auditTargets(root: Element = document.body): Fault[] {
  return drawn(root)
    .filter((element) => element.matches(CLICKABLE))
    .filter((element) => !element.matches(':disabled, [aria-disabled="true"]'))
    .filter(
      (element) => !(element.tagName === 'A' && getComputedStyle(element).display === 'inline'),
    )
    .flatMap((element) => {
      const { width, height } = reach(element.closest('label') ?? element);
      return width < 43.5 || height < 43.5
        ? [
            {
              rule: 'target' as const,
              element: describe(element),
              expected: '44 × 44',
              found: `${Math.round(width)} × ${Math.round(height)}`,
            },
          ]
        : [];
    });
}

/** The element's box, and how far its `::after` carries it. */
function reach(element: Element): { width: number; height: number } {
  const box = element.getBoundingClientRect();
  const after = getComputedStyle(element, '::after');
  if (after.content === 'none' || after.position !== 'absolute') return box;
  const beyond = (side: string) => Math.max(0, -Number.parseFloat(side) || 0);
  return {
    width: box.width + beyond(after.left) + beyond(after.right),
    height: box.height + beyond(after.top) + beyond(after.bottom),
  };
}
