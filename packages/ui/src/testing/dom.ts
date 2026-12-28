/** What the audits share. Plain DOM: they run in any page, with no test library. */

/** Marks a wrong example shown on purpose: no audit looks inside. */
const COUNTER_EXAMPLE = '[data-counter-example]';

/** The root and what it holds that is drawn: nothing hidden, no drawing's insides. */
export function drawn(root: Element): HTMLElement[] {
  return [root, ...root.querySelectorAll('*')].filter(
    (element): element is HTMLElement => element instanceof HTMLElement && isShown(element),
  );
}

export function isShown(element: Element): boolean {
  if (element.closest(`${COUNTER_EXAMPLE},[hidden],[inert]`)) return false;
  if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  const box = element.getBoundingClientRect();
  // A text for screen readers only is one pixel wide.
  return box.width > 1 && box.height > 1;
}

/** Whether the element itself writes something. */
export function ownText(element: Element): string {
  return [...element.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent?.trim() ?? '')
    .join(' ')
    .trim();
}

export function describe(element: Element): string {
  const name = element.tagName.toLowerCase();
  const marks = [...element.attributes]
    .filter(({ name: at }) => at.startsWith('data-') || at === 'role' || at === 'aria-label')
    .map(({ name: at, value }) => (value ? `[${at}="${value}"]` : `[${at}]`))
    .join('');
  const classes = element.getAttribute('class')?.trim().split(/\s+/).slice(0, 4).join('.');
  const text = element.textContent?.trim().slice(0, 30);
  return `${name}${marks}${classes ? `.${classes}` : ''}${text ? ` “${text}”` : ''}`;
}
