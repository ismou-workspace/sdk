const MODIFIERS = ['Ctrl', 'Shift', 'Alt'];

/** Whether a key press is the one `keys` names. A sequence (`G M`) never is. */
export function matchesKeys(keys: string, event: KeyboardEvent): boolean {
  const parts = keys.split(' ');
  const [key, ...more] = parts.filter((part) => !MODIFIERS.includes(part));
  if (key === undefined || more.length > 0) return false;
  if ((event.ctrlKey || event.metaKey) !== parts.includes('Ctrl')) return false;
  if (event.altKey !== parts.includes('Alt')) return false;
  // A sign such as `?` already says how it is typed.
  const typed = key.length === 1 && !/[a-z0-9]/i.test(key);
  if (!typed && event.shiftKey !== parts.includes('Shift')) return false;
  return event.key.toLowerCase() === (key === 'Space' ? ' ' : key.toLowerCase());
}

/** Whether the keys belong to something else now: a field, a dialog, a menu, the bar. */
export function isBusy(event: KeyboardEvent): boolean {
  const { target } = event;
  const writing =
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
  return writing || document.querySelector('dialog[open], [role="menu"]') !== null;
}
