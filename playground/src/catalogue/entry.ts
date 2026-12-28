import type { ReactNode } from 'react';
import type { GroupId } from './groups.ts';

/** One state of a component: a panel of its page, and a page of its own for the tests. */
export interface State {
  /** In its address: `/<entry>/<state>`. */
  id: string;
  name: string;
  render(): ReactNode;
  /** It covers the page (a dialog, a menu): shown in frames only. */
  overlay?: boolean;
}

/** A component in the catalogue: `pages/<group>/<component>.page.tsx` exports one by default. */
export interface Entry {
  /** The file's name, kebab-case. */
  id: string;
  /** The component's. */
  name: string;
  group: GroupId;
  /** Its rule and its measures, then what differs on a phone. */
  text: string;
  states: State[];
  /** `false` when a phone has nothing to show. */
  phone?: boolean;
}

export function defineEntry(entry: Entry): Entry {
  return entry;
}
