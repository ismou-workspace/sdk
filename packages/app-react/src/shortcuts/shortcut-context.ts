import { createContext } from 'react';
import type { PlatformShortcut } from './use-platform-shortcuts.ts';

export interface ShortcutSet {
  group: string;
  read: () => readonly PlatformShortcut[];
}

export interface Shortcuts {
  /** Registers a set until what it returns. */
  add: (set: ShortcutSet) => () => void;
  /** Opens the sheet listing them (`?`). */
  open: () => void;
}

export const ShortcutsContext = createContext<Shortcuts | null>(null);
