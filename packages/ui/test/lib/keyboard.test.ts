import { describe, expect, it } from 'vitest';
import { isModShortcut, modShortcutAria } from '../../src/lib/keyboard.ts';

const press = (
  key: string,
  modifiers: Partial<Record<'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey', boolean>>,
) => ({
  key,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...modifiers,
});

describe('isModShortcut', () => {
  it('takes either ⌘ or Ctrl, whatever the case of the key', () => {
    expect(isModShortcut(press('k', { metaKey: true }), 'k')).toBe(true);
    expect(isModShortcut(press('K', { ctrlKey: true }), 'k')).toBe(true);
  });

  it('refuses a bare key, another key, and Shift or Alt on top', () => {
    expect(isModShortcut(press('k', {}), 'k')).toBe(false);
    expect(isModShortcut(press('j', { ctrlKey: true }), 'k')).toBe(false);
    expect(isModShortcut(press('k', { ctrlKey: true, shiftKey: true }), 'k')).toBe(false);
    expect(isModShortcut(press('k', { metaKey: true, altKey: true }), 'k')).toBe(false);
  });
});

describe('modShortcutAria', () => {
  it('names the modifier of the platform', () => {
    expect(modShortcutAria('k', true)).toBe('Meta+K');
    expect(modShortcutAria('k', false)).toBe('Control+K');
  });
});
