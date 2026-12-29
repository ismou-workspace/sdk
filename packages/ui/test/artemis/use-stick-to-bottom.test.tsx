import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAtBottom, useStickToBottom } from '../../src/artemis/use-stick-to-bottom.ts';

interface Metrics {
  scrollHeight: number;
  clientHeight: number;
  scrollTop: number;
}

// jsdom lays nothing out: the scroller's metrics are the test's, and what grows is observed by hand.
let grew: (() => void) | undefined;
class FakeResizeObserver {
  constructor(callback: () => void) {
    grew = callback;
  }
  observe() {}
  disconnect() {}
  unobserve() {}
}

// The thread has no scroller of its own: the page it is in (`[data-page]`) scrolls.
function Thread({ followKey }: { followKey?: string }) {
  const { contentRef, atEnd, hasNew } = useStickToBottom(followKey);
  return (
    <main data-page data-testid="scroller">
      <div ref={contentRef}>messages</div>
      <span data-testid="at-end">{String(atEnd)}</span>
      <span data-testid="has-new">{String(hasNew)}</span>
    </main>
  );
}

/** The scroller's metrics, as the test sets them: `scrollTop` moves as the hook scrolls it. */
function metricsOf(element: HTMLElement, metrics: Metrics) {
  Object.defineProperties(element, {
    scrollHeight: { configurable: true, get: () => metrics.scrollHeight },
    clientHeight: { configurable: true, get: () => metrics.clientHeight },
    scrollTop: {
      configurable: true,
      get: () => metrics.scrollTop,
      set: (value: number) => {
        metrics.scrollTop = value;
      },
    },
  });
  return metrics;
}

const scroller = () => screen.getByTestId('scroller');
const atEnd = () => screen.getByTestId('at-end').textContent;
const hasNew = () => screen.getByTestId('has-new').textContent;

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  // Each frame runs at once: what the hook does per frame, it does here synchronously.
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  grew = undefined;
});

describe('isAtBottom', () => {
  it('counts the end as a line away, no further', () => {
    expect(isAtBottom({ scrollHeight: 1000, clientHeight: 400, scrollTop: 600 })).toBe(true);
    expect(isAtBottom({ scrollHeight: 1000, clientHeight: 400, scrollTop: 552 })).toBe(true);
    expect(isAtBottom({ scrollHeight: 1000, clientHeight: 400, scrollTop: 551 })).toBe(false);
  });
});

describe('useStickToBottom', () => {
  it('follows at once what settles as the thread opens, before any frame', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    const frames = vi.fn();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames();
      callback(0);
      return 1;
    });
    render(<Thread />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());

    metrics.scrollHeight = 1300;
    now.mockReturnValue(500);
    act(() => grew?.());

    expect(metrics.scrollTop).toBe(900);
    expect(frames).not.toHaveBeenCalled();
    now.mockRestore();
  });

  it('never follows what grows once the thread has settled: it tells it, as the end leaves the view', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    render(<Thread />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());
    now.mockReturnValue(5000);

    for (let height = 1100; height <= 2000; height += 100) {
      metrics.scrollHeight = height;
      act(() => grew?.());
    }

    expect(metrics.scrollTop).toBe(600);
    expect(atEnd()).toBe('false');
    expect(hasNew()).toBe('true');
    now.mockRestore();
  });

  it('glides once to the end for a message the person sent, even from further up, then lets go', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    // Frames wait to be run, as in a browser: a glide that ended is no longer under way.
    const queue: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      queue.push(callback),
    );
    const flush = () =>
      act(() => {
        for (let frame = 1; frame <= 200 && queue.length > 0; frame++) queue.shift()?.(frame * 16);
      });
    const { rerender } = render(<Thread followKey="first" />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());
    metrics.scrollTop = 100;
    fireEvent.scroll(scroller());
    expect(atEnd()).toBe('false');
    now.mockReturnValue(5000);

    // The message and the room of its answer are there already: one glide reaches the end.
    metrics.scrollHeight = 1100;
    rerender(<Thread followKey="second" />);
    flush();
    expect(atEnd()).toBe('true');
    expect(metrics.scrollTop).toBe(700);

    // The answer written after that is not followed.
    metrics.scrollHeight = 1600;
    act(() => grew?.());
    expect(metrics.scrollTop).toBe(700);
    expect(hasNew()).toBe('true');
    now.mockRestore();
  });

  it('never scrolls a person who is reading, whatever arrives, and tells what did', () => {
    render(<Thread />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());
    metrics.scrollTop = 300;
    fireEvent.scroll(scroller());
    for (let height = 1100; height <= 2000; height += 100) {
      metrics.scrollHeight = height;
      act(() => grew?.());
    }
    expect(metrics.scrollTop).toBe(300);
    expect(hasNew()).toBe('true');
  });

  it('is told it is back at the end when the person scrolls there', () => {
    render(<Thread />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());
    metrics.scrollTop = 200;
    fireEvent.scroll(scroller());
    metrics.scrollHeight = 1200;
    act(() => grew?.());
    expect(hasNew()).toBe('true');

    metrics.scrollTop = 800;
    fireEvent.scroll(scroller());

    expect(atEnd()).toBe('true');
    expect(hasNew()).toBe('false');
  });
});
