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
 * Moves a thread to its end when people need it, and otherwise leaves it alone. It never follows
 * an answer being written: a thread that moves under what people read is a thread they fight.
 * - when it opens it shows its end at once, and what settles within a second (`SETTLE_MS`: lazy
 *   blocks, titles, pictures) is followed at once too, before the next paint, so nothing slides;
 * - a new `followKey` (a message the person just sent, with the room of its answer already in the
 *   thread) glides to the end, once, even if they had scrolled up; instantly under reduced motion.
 *   Whatever grows after that is not followed;
 * - a person who scrolls up stops the glide and the settling. What arrives while the end is out of
 *   view is told (`hasNew`), never scrolled to; the button of `scrollToLatest` brings them back.
 *
 * The scroller is the page the thread is in (the closest `[data-page]`, which `AppPage` scrolls):
 * the thread has none of its own. Put `contentRef` on what grows inside the page.
 */
export function useStickToBottom(followKey?: string) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const scrollerOf = React.useCallback(
    () => contentRef.current?.closest<HTMLElement>('[data-page]') ?? null,
    [],
  );
  /** Whether the person scrolled up since the thread went to its end: then nothing moves it. */
  const reading = React.useRef(false);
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
  /** Writes the position: the glide's own moves are not the person's (`lastTop`). */
  const moveTo = React.useCallback((scroller: HTMLElement, top: number) => {
    scroller.scrollTop = top;
    lastTop.current = scroller.scrollTop;
  }, []);
  const step = React.useCallback(
    (now: number) => {
      frame.current = null;
      const scroller = scrollerOf();
      if (!scroller || reading.current) {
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
    [moveTo, scrollerOf],
  );
  /** Glides to the end, which is where it is each frame, until it is reached. */
  const glide = React.useCallback(() => {
    reading.current = false;
    setAtEnd(true);
    setHasNew(false);
    if (frame.current === null) frame.current = requestAnimationFrame(step);
  }, [step]);
  // What grows: followed at once while the thread settles, told afterwards, never scrolled to.
  React.useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const mountedAt = performance.now();
    const observer = new ResizeObserver(() => {
      const scroller = scrollerOf();
      if (!scroller || reading.current) {
        if (reading.current) setHasNew(true);
        return;
      }
      if (performance.now() - mountedAt < SETTLE_MS) {
        // Before the next paint: the bubbles don't move, the thread only gets longer under them.
        stop();
        moveTo(scroller, scroller.scrollHeight - scroller.clientHeight);
      } else if (frame.current === null && !isAtBottom(scroller)) {
        // Not gliding, and the end went out of view: it is told, not followed.
        setAtEnd(false);
        setHasNew(true);
      }
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [stop, moveTo, scrollerOf]);
  // A message the person sent: the thread glides to it once, even from further up.
  React.useLayoutEffect(() => {
    const scroller = scrollerOf();
    reading.current = false;
    if (!scroller) return;
    if (rendered.current) glide();
    else {
      moveTo(scroller, scroller.scrollHeight);
      setAtEnd(true);
      setHasNew(false);
    }
    rendered.current = true;
  }, [followKey, glide, moveTo, scrollerOf]);
  const onScroll = React.useCallback(() => {
    const scroller = scrollerOf();
    if (!scroller) return;
    if (isAtBottom(scroller)) {
      setAtEnd(true);
      setHasNew(false);
      reading.current = false;
    } else {
      setAtEnd(false);
      // Only the person scrolls up (the glide only goes down, and a thread that shrinks is
      // clamped to its end, which counts as the end): nothing moves the thread any more.
      if (scroller.scrollTop < lastTop.current - 1) {
        reading.current = true;
        stop();
      }
    }
    lastTop.current = scroller.scrollTop;
  }, [stop, scrollerOf]);
  // The page scrolls, not the thread: its scroll is listened to there (scroll events don't bubble).
  React.useLayoutEffect(() => {
    const scroller = scrollerOf();
    if (!scroller) return;
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, [onScroll, scrollerOf]);
  return { contentRef, atEnd, hasNew, scrollToLatest: glide };
}
