import { useContext, useEffect, useRef } from 'react';
import { ShortcutsContext } from './shortcut-context.ts';

export interface PlatformShortcut {
  /** As the sheet writes them: `J`, `Shift X`, `Ctrl E` (⌘ too), `Delete`, `Space`. */
  keys: string;
  label: string;
  /** Left out: only listed, a component answering the keys itself. */
  run?: () => void;
  /** `false`: neither runs nor listed. */
  when?: boolean;
}

/**
 * Shortcuts of a list or a page while mounted, listed by `?` under `group`. None runs while
 * typing, in a dialog, in a menu, or with the bar open. A later one takes the keys of an earlier.
 */
export function usePlatformShortcuts(
  shortcuts: readonly PlatformShortcut[],
  { group }: { group: string },
): void {
  const registry = useContext(ShortcutsContext);
  const latest = useRef(shortcuts);
  latest.current = shortcuts;
  useEffect(() => registry?.add({ group, read: () => latest.current }), [registry, group]);
}
