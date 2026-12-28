import * as React from 'react';

/** Where the indicator sits in its list: the selected item's box. */
export interface IndicatorBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const sameBox = (a: IndicatorBox, b: IndicatorBox) =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/**
 * Follows the item of `listRef` matching `selectedSelector`, for a pill that slides from one
 * selected item to the next. The list must be `relative`; the item may sit at any depth in it (its
 * box is measured against the list, whatever its own offset parent). `box` is `undefined` until
 * measured (and when nothing is selected): the items draw their own selected background meanwhile.
 * The first position is set without a transition; later ones slide (`animate`).
 */
export function useSlidingIndicator(
  listRef: React.RefObject<HTMLElement | null>,
  selectedSelector: string,
): { box: IndicatorBox | undefined; animate: boolean } {
  const [box, setBox] = React.useState<IndicatorBox>();
  const [animate, setAnimate] = React.useState(false);

  React.useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const selected = list.querySelector<HTMLElement>(selectedSelector);
      setBox((current) => {
        if (!selected) return undefined;
        // Against the list's own box, its border and scroll taken out: the item's offset parent
        // may be a row of its own.
        const listBox = list.getBoundingClientRect();
        const box = selected.getBoundingClientRect();
        const next = {
          x: box.left - listBox.left - list.clientLeft + list.scrollLeft,
          y: box.top - listBox.top - list.clientTop + list.scrollTop,
          width: box.width,
          height: box.height,
        };
        return current && sameBox(current, next) ? current : next;
      });
    };
    measure();
    // Labels change width (a language, a font loading), and the selection changes.
    const resizes = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined;
    resizes?.observe(list);
    for (const child of list.children) resizes?.observe(child);
    const mutations = new MutationObserver(measure);
    mutations.observe(list, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-state', 'data-active', 'aria-pressed'],
    });
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => {
      cancelAnimationFrame(frame);
      resizes?.disconnect();
      mutations.disconnect();
    };
  }, [listRef, selectedSelector]);

  return { box, animate };
}
