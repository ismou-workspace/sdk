import type { Entry, State } from './entry.ts';
import { GROUPS } from './groups.ts';

/**
 * One state alone and bare: what the tests measure and the phone's frame shows. It is one screen, so
 * one ink action at most.
 */
export function Screen({ entry, state }: { entry: Entry; state: State }) {
  const tint = GROUPS.find((group) => group.id === entry.group)?.tint;
  return (
    <main data-screen data-page data-tint={tint} className="h-dvh overflow-y-auto p-4">
      {state.render()}
    </main>
  );
}
