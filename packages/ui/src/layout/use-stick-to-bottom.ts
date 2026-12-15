import * as React from 'react';

/** How close to the end still counts as being at the end (a line of text, roughly). */
export const BOTTOM_TOLERANCE_PX = 48;

export interface ScrollMetrics {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
}

/** Whether a scroller shows its end: within a line of it. */
export function isAtBottom(metrics: ScrollMetrics, tolerance = BOTTOM_TOLERANCE_PX): boolean {
  return metrics.scrollHeight - metrics.scrollTop - metrics.clientHeight <= tolerance;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Keeps a thread at its end while it grows, as a messenger does:
 * - pinned while the person is at the end, whatever grows (a streaming answer) keeps the end in
 *   view, once per frame rather than per token. A person who scrolls up is not pulled down: the
 *   thread unpins, and pins again once they are back at the end;
 * - a new `followKey` (a message just sent or received) scrolls to the end smoothly, instantly
 *   under reduced motion (and on the first render, which has nothing to animate from).
 *
 * Put `scrollRef` on the scrolling element, `contentRef` on what grows inside it, `onScroll` on
 * the scrolling element's `onScroll`.
 */
export function useStickToBottom(followKey?: string) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const pinned = React.useRef(true);
  const lastTop = React.useRef(0);
  const frame = React.useRef<number | null>(null);
  const rendered = React.useRef(false);
  const [atEnd, setAtEnd] = React.useState(true);

  const scrollToEnd = React.useCallback((smooth: boolean) => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    pinned.current = true;
    setAtEnd(true);
    scroller.scrollTo({
      top: scroller.scrollHeight,
      behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto',
    });
  }, []);

  // What grows is followed, once per frame: the pinned thread keeps its end in view.
  React.useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const pin = () => {
      frame.current = null;
      if (pinned.current) scrollToEnd(false);
    };
    const observer = new ResizeObserver(() => {
      if (pinned.current && frame.current === null) frame.current = requestAnimationFrame(pin);
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [scrollToEnd]);

  // A new message: the thread glides to it, once it has been shown.
  React.useLayoutEffect(() => {
    scrollToEnd(rendered.current);
    rendered.current = true;
  }, [followKey, scrollToEnd]);

  const onScroll = React.useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (isAtBottom(scroller)) pinned.current = true;
    // Only the person scrolls up: a growing thread moves no scroll position of its own.
    else if (scroller.scrollTop < lastTop.current) pinned.current = false;
    lastTop.current = scroller.scrollTop;
    setAtEnd(pinned.current);
  }, []);

  const scrollToLatest = React.useCallback(() => scrollToEnd(true), [scrollToEnd]);

  return { scrollRef, contentRef, atEnd, onScroll, scrollToLatest };
}
