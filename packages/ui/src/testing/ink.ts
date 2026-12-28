import { describe, drawn, isShown } from './dom.ts';
import type { Fault } from './fault.ts';

/**
 * One ink action per screen: a `data-screen` holds at most one `data-ink` of its own. A dialog is a
 * screen too, and brings its own.
 */
export function auditInk(root: Element = document.body): Fault[] {
  return drawn(root)
    .filter((screen) => screen.hasAttribute('data-screen'))
    .flatMap((screen) => {
      const actions = [...screen.querySelectorAll('[data-ink]')].filter(
        (action) => action.closest('[data-screen]') === screen && isShown(action),
      );
      return actions.length > 1
        ? [
            {
              rule: 'ink' as const,
              element: describe(screen),
              expected: 'one ink action',
              found: actions.map(describe).join(', '),
            },
          ]
        : [];
    });
}
