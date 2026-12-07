/** Whether the keyboard has a ⌘ key (Apple's systems): shortcuts take it instead of Ctrl. */
export function isApplePlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
}

/**
 * Whether a key press is the shortcut ⌘ / Ctrl + `key` (a letter), without Shift or Alt: either
 * modifier works everywhere, as people switching systems expect.
 */
export function isModShortcut(
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>,
  key: string,
): boolean {
  return (
    event.key.toLowerCase() === key.toLowerCase() &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey
  );
}

/** The shortcut as `aria-keyshortcuts` names it (`Meta+K`, `Control+K`). */
export function modShortcutAria(key: string, apple = isApplePlatform()): string {
  return `${apple ? 'Meta' : 'Control'}+${key.toUpperCase()}`;
}
