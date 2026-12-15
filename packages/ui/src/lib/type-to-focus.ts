import * as React from 'react';

/** The fields a person types into: typing in one of them is typing there, not a shortcut. */
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/**
 * Typing anywhere puts the focus in this text, and its first character is typed into it: a plain
 * key press, with no field already taking the keys. While a dialog is open (the assistant's
 * panel, a menu's dialog), only a text inside that dialog takes them.
 */
export function useTypeToFocus(field: React.RefObject<HTMLTextAreaElement | null>): void {
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const text = field.current;
      if (!text || text.disabled || event.defaultPrevented) return;
      // A character, not a key (Enter, Escape, the arrows), and no shortcut.
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
      // This text hidden (a closed panel), or another field already taking the keys.
      if (text.closest('[hidden]')) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.matches(EDITABLE)) return;
      // An open dialog that does not hold this text keeps the page's keys to itself.
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]:not([hidden])');
      if (dialog && !dialog.contains(text)) return;

      text.focus({ preventScroll: true });
      const end = text.value.length;
      text.setSelectionRange(end, end);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [field]);
}
