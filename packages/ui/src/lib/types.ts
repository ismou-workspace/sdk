import type { Icon } from '@phosphor-icons/react';
import type { DotTint } from '../show/dot.tsx';
import type { MediaProps } from '../show/media.tsx';

/** One of the values a person picks from (a select, a radio, segments). */
export interface Choice<V extends string = string> {
  value: V;
  label: string;
  /** A second line under the label. */
  hint?: string;
  media?: MediaProps;
  /** The title of the group it belongs to. */
  group?: string;
  /** Why it can't be picked: said under its label. */
  disabled?: string;
}

/** A line of a menu: an action, a heading or a rule. */
export type MenuItem =
  | {
      id: string;
      label: string;
      icon?: Icon;
      media?: MediaProps;
      /** A colour dot in place of the icon: a calendar's, a label's. */
      dot?: DotTint;
      hint?: string;
      shortcut?: string;
      /** A choice among others: ticked, and its icon filled. */
      checked?: boolean;
      danger?: boolean;
      /** Why it can't be picked. */
      disabled?: string;
      onSelect?: () => void;
      /** A list that opens in place. */
      items?: MenuItem[];
    }
  | { heading: string }
  | 'line';

/** Something that can be done to what is selected or shown. */
export interface Action {
  id: string;
  label: string;
  icon?: Icon;
  danger?: boolean;
  onAct: () => void | Promise<void>;
  /** A list that opens from it, in place of `onAct`: "Labels", "Move to". */
  items?: MenuItem[];
  /**
   * Why it can't apply, on a `SelectionBar`: it stays in its place, dimmed, and names the reason.
   * `onAct` then only says why, for who has no pointer to rest on it.
   */
  off?: string;
}
