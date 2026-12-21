import * as React from 'react';

/** How close to the end still counts as being at the end (a line of text, roughly). */
export const BOTTOM_TOLERANCE_PX = 48;

/**
 * How long the thread takes to cover most of the way to the end: each frame it covers a share of
 * what is left (an ease-out), so a thread that keeps growing is followed without ever stopping.
 */
export const FOLLOW_EASE_MS = 120;

/**
 * For this long after the thread appears, what grows is followed at once, not glided to: a thread
 * that opens settles (pictures, lazy blocks, titles that arrive) and a glide would slide every
 * bubble at once, as if it were drawn again.
 */
export const SETTLE_MS = 1000;
/** A frame is never counted shorter or longer than this: a hidden tab or a test must not stall it. */
const FRAME_MS = { min: 8, max: 50 } as const;

/** Further than this many screens from the end, the thread jumps instead of gliding. */
const GLIDE_SCREENS = 3;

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
 * Keeps a thread at its end while it grows, as a messenger does. One follower does all the
 * scrolling: each frame it covers a share of the way to the end _as it is now_, so whatever grows
 * (a message, a streaming answer, a line of status) is followed in a continuous glide, never cut
 * short by a second scroll.
 * - what grows within a second of the thread appearing is followed at once (`SETTLE_MS`), so a
 *   thread that settles as it opens never slides;
 * - pinned while the person is at the end. A person who scrolls up is not pulled down: the thread
 *   unpins (the follower stops), and pins again once they are back at the end. Content that
 *   arrives meanwhile is told (`hasNew`), never scrolled to;
 * - a new `followKey` (a message the person just sent) pins the thread again, even if they had
 *   scrolled up, and glides to the end; instantly under reduced motion (and on the first render,
 *   which has nothing to animate from).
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
  const lastFrameAt = React.useRef<number | null>(null);
  const rendered = React.useRef(false);
  const [atEnd, setAtEnd] = React.useState(true);
  const [hasNew, setHasNew] = React.useState(false);

  const stop = React.useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    lastFrameAt.current = null;
  }, []);

  /** Writes the position: the follower's own moves are not the person's (`lastTop`). */
  const moveTo = React.useCallback((scroller: HTMLElement, top: number) => {
    scroller.scrollTop = top;
    lastTop.current = scroller.scrollTop;
  }, []);

  const step = React.useCallback(
    (now: number) => {
      frame.current = null;
      const scroller = scrollRef.current;
      if (!scroller || !pinned.current) {
        lastFrameAt.current = null;
        return;
      }
      const end = scroller.scrollHeight - scroller.clientHeight;
      const left = end - scroller.scrollTop;
      if (left <= 0) {
        lastFrameAt.current = null;
        return;
      }
      const elapsed = Math.min(
        FRAME_MS.max,
        Math.max(FRAME_MS.min, lastFrameAt.current === null ? 16 : now - lastFrameAt.current),
      );
      lastFrameAt.current = now;
      // The share of the way covered this frame: frame-rate independent.
      const share = 1 - Math.exp(-elapsed / (FOLLOW_EASE_MS / 3));
      const far = left > scroller.clientHeight * GLIDE_SCREENS;
      const next =
        far || left < 1.5 || prefersReducedMotion() ? end : scroller.scrollTop + left * share;
      moveTo(scroller, next);
      if (next < end) frame.current = requestAnimationFrame(step);
      else lastFrameAt.current = null;
    },
    [moveTo],
  );

  /** Follows the end from now on, until it is reached. */
  const follow = React.useCallback(() => {
    if (frame.current === null) frame.current = requestAnimationFrame(step);
  }, [step]);

  const pin = React.useCallback(() => {
    pinned.current = true;
    setAtEnd(true);
    setHasNew(false);
  }, []);

  // What grows is followed: the pinned thread glides to keep its end in view, the other one tells
  // there is something new below.
  React.useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const mountedAt = performance.now();
    const observer = new ResizeObserver(() => {
      if (!pinned.current) {
        setHasNew(true);
        return;
      }
      const scroller = scrollRef.current;
      if (scroller && performance.now() - mountedAt < SETTLE_MS) {
        // Before the next paint: the bubbles don't move, the thread only gets longer under them.
        stop();
        moveTo(scroller, scroller.scrollHeight - scroller.clientHeight);
      } else follow();
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [follow, stop, moveTo]);

  // A message the person sent: the thread pins again and glides to it, once it has been shown.
  React.useLayoutEffect(() => {
    const scroller = scrollRef.current;
    pin();
    if (!scroller) return;
    if (rendered.current) follow();
    else moveTo(scroller, scroller.scrollHeight);
    rendered.current = true;
  }, [followKey, pin, follow, moveTo]);

  const onScroll = React.useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (isAtBottom(scroller)) {
      if (!pinned.current) pin();
    } else if (scroller.scrollTop < lastTop.current - 1) {
      // Only the person scrolls up (the follower only goes down, and a thread that shrinks is
      // clamped to its end, which counts as the end): the thread stops following.
      pinned.current = false;
      stop();
      setAtEnd(false);
    }
    lastTop.current = scroller.scrollTop;
  }, [pin, stop]);

  const scrollToLatest = React.useCallback(() => {
    pin();
    follow();
  }, [pin, follow]);

  return { scrollRef, contentRef, atEnd, hasNew, onScroll, scrollToLatest };
}
