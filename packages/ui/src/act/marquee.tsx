import SelectionArea from '@viselect/vanilla';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

/** What the marquee picks: elements carrying their id in this attribute. */
export const SELECTABLE_ATTRIBUTE = 'data-selectable-id';

/** The frame one draws: an ink outline on a veil of 8 %. */
export function Marquee({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div aria-hidden style={style} className={cn('marquee-box pointer-events-none', className)} />
  );
}

export interface MarqueeOptions {
  /** A frame starts; `additive` with Shift, Ctrl or ⌘: it adds to what is picked. */
  onStart: (additive: boolean) => void;
  /** The ids the frame touches now. */
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}

/** The browser would select the text under the frame: it can't while one is drawn. */
function holdTextSelection(): () => void {
  window.getSelection()?.removeAllRanges();
  const { style } = document.documentElement;
  const previous = style.userSelect;
  style.userSelect = 'none';
  return () => {
    style.userSelect = previous;
  };
}

/**
 * Picks things by drawing a frame from an empty place of the element given its `ref`: every element
 * it touches (`SELECTABLE_ATTRIBUTE`) is picked, and it scrolls near the edges. None on touch.
 */
export function useMarquee({ onStart, onChange, disabled = false }: MarqueeOptions) {
  const callbacks = React.useRef({ onStart, onChange });
  callbacks.current = { onStart, onChange };
  const [container, setContainer] = React.useState<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!container || disabled) return;
    const selector = `[${SELECTABLE_ATTRIBUTE}]`;
    const area = new SelectionArea({
      selectables: [selector],
      startAreas: [container],
      boundaries: [container],
      selectionAreaClass: 'marquee-box',
      behaviour: {
        startThreshold: 8,
        overlap: 'keep',
        intersect: 'touch',
        scrolling: { speedDivider: 10, manualSpeed: 750, startScrollMargins: { x: 0, y: 24 } },
      },
      features: { touch: false, range: false, singleTap: { allow: false, intersect: 'native' } },
    });
    // The browser sends a click once the button is released: after a frame, it isn't one.
    let moved = false;
    const swallow = (event: MouseEvent) => {
      if (!moved) return;
      moved = false;
      event.stopPropagation();
      event.preventDefault();
    };
    container.addEventListener('click', swallow, { capture: true });
    let release: (() => void) | undefined;
    area
      .on('beforestart', ({ event }) => {
        moved = false;
        if (!event) return false;
        if ('button' in event && event.button !== 0) return false;
        // On an element, it is that element's press.
        return !(event.target as Element | null)?.closest(selector);
      })
      .on('start', ({ event }) => {
        moved = true;
        release = holdTextSelection();
        const additive = !!event && (event.ctrlKey || event.metaKey || event.shiftKey);
        if (!additive) area.clearSelection();
        callbacks.current.onStart(additive);
      })
      .on('move', ({ store }) => {
        callbacks.current.onChange(
          store.selected
            .map((element) => element.getAttribute(SELECTABLE_ATTRIBUTE))
            .filter((id): id is string => id !== null),
        );
      })
      .on('stop', () => {
        release?.();
        release = undefined;
        area.clearSelection(false, true);
      });
    return () => {
      release?.();
      container.removeEventListener('click', swallow, { capture: true });
      area.destroy();
    };
  }, [container, disabled]);

  return setContainer;
}
