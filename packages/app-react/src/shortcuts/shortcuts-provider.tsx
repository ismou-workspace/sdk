import { useLauncher } from '@ismou-workspace/app-client';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { type ShortcutGroup, Shortcuts as ShortcutSheet } from '@ismou-workspace/ui';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useMessagesContext } from '../messages/messages-context.ts';
import { isCurrentAppEntry, launchEntry } from '../use-launcher.ts';
import { isBusy, matchesKeys } from './keys.ts';
import { type ShortcutSet, type Shortcuts, ShortcutsContext } from './shortcut-context.ts';

/** How long after `G` the letter of an app still counts. */
export const GO_TO_MS = 1200;

/**
 * The window's keyboard: what the pages register, `Ctrl Z`, `?` and `G` then an app's letter.
 * (`/`, `Ctrl K` and `Ctrl J` are the bar's own.)
 */
export function ShortcutsProvider({ children }: { children: ReactNode }) {
  const t = useSharedMessages().platform.shortcuts;
  const launcher = useLauncher();
  const { undoLast, navigate } = useMessagesContext();
  const [sets] = useState(() => new Set<ShortcutSet>());
  const [groups, setGroups] = useState<ShortcutGroup[] | null>(null);
  const goTo = useRef<number>(0);
  const entries = launcher.data?.entries ?? [];

  const list = (): ShortcutGroup[] => {
    const apple = /Mac|iPhone|iPad|iPod/i.test(window.navigator.platform);
    const byTitle = new Map<string, Map<string, string>>();
    const add = (title: string, keys: string, label: string) => {
      const group = byTitle.get(title) ?? new Map<string, string>();
      byTitle.set(title, group.set(apple ? keys.replace('Ctrl ', '⌘ ') : keys, label));
    };
    add(t.everywhere, '/', t.search);
    add(t.everywhere, 'Ctrl J', t.ask);
    for (const entry of entries) {
      if (entry.goKey && !isCurrentAppEntry(entry)) {
        add(t.everywhere, `G ${entry.goKey.toUpperCase()}`, t.goTo(entry.name));
      }
    }
    add(t.everywhere, 'Ctrl Z', t.undo);
    add(t.everywhere, '?', t.help);
    for (const set of sets) {
      for (const shortcut of set.read()) {
        if (shortcut.when !== false) add(set.group, shortcut.keys, shortcut.label);
      }
    }
    return [...byTitle].map(([title, shortcuts]) => ({
      title,
      shortcuts: [...shortcuts].map(([keys, label]) => ({ keys, label })),
    }));
  };
  const latest = useRef({ list, entries, navigate, undoLast });
  latest.current = { list, entries, navigate, undoLast };

  const registry = useMemo<Shortcuts>(
    () => ({
      add: (set) => {
        sets.add(set);
        return () => {
          sets.delete(set);
        };
      },
      open: () => setGroups(latest.current.list()),
    }),
    [sets],
  );

  useEffect(() => {
    const builtIn: readonly { keys: string; run: () => void }[] = [
      { keys: 'Ctrl Z', run: () => void latest.current.undoLast() },
      { keys: '?', run: registry.open },
    ];
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isBusy(event)) return;
      const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
      const going = goTo.current > 0 && Date.now() - goTo.current <= GO_TO_MS;
      goTo.current = 0;
      const entry =
        going && plain
          ? latest.current.entries.find((one) => one.goKey === event.key.toLowerCase())
          : undefined;
      if (entry) {
        event.preventDefault();
        launchEntry(entry, latest.current.navigate);
        return;
      }
      // The last registered wins: a list over its page, a page over the platform.
      const pages = [...sets].flatMap((set) => set.read()).reverse();
      const found = [...pages, ...builtIn].find(
        (one) => one.run && !('when' in one && one.when === false) && matchesKeys(one.keys, event),
      );
      if (found?.run) {
        event.preventDefault();
        found.run();
        return;
      }
      if (plain && event.key.toLowerCase() === 'g') goTo.current = Date.now();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sets, registry]);

  return (
    <ShortcutsContext.Provider value={registry}>
      {children}
      <ShortcutSheet open={groups !== null} onClose={() => setGroups(null)} groups={groups ?? []} />
    </ShortcutsContext.Provider>
  );
}
