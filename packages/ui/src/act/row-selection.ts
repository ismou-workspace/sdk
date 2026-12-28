import * as React from 'react';

/** What a row needs to be picked, given to `Row`'s `selection`. */
export interface RowPick {
  picked: boolean;
  /** Something is picked already: the whole row picks, and every circle shows. */
  choosing: boolean;
  /** Picks or drops it; `range` (Shift) up to it from the last one. */
  onPick: (options?: { range?: boolean }) => void;
}

export interface RowSelection {
  selected: ReadonlySet<string>;
  choosing: boolean;
  select: (ids: Iterable<string>) => void;
  clear: () => void;
  rowPick: (id: string) => RowPick;
}

/** Choosing several of a list: the circle, `X`, a long press, then Shift for a range. */
export function useRowSelection(ids: readonly string[]): RowSelection {
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(new Set());
  const last = React.useRef<string>(undefined);
  const choosing = selected.size > 0;

  const rowPick = (id: string): RowPick => ({
    picked: selected.has(id),
    choosing,
    onPick: ({ range = false } = {}) => {
      const from = last.current === undefined ? -1 : ids.indexOf(last.current);
      last.current = id;
      setSelected((current) => {
        const next = new Set(current);
        if (range && from >= 0) {
          const to = ids.indexOf(id);
          for (const one of ids.slice(Math.min(from, to), Math.max(from, to) + 1)) next.add(one);
        } else if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
  });

  return {
    selected,
    choosing,
    select: (chosen) => setSelected(new Set(chosen)),
    clear: React.useCallback(() => setSelected(new Set()), []),
    rowPick,
  };
}
