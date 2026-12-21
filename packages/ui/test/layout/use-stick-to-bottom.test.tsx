import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAtBottom, useStickToBottom } from '../../src/layout/use-stick-to-bottom.ts';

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

function Thread({ followKey }: { followKey?: string }) {
  const { scrollRef, contentRef, atEnd, hasNew, onScroll } = useStickToBottom(followKey);
  return (
    <div ref={scrollRef} data-testid="scroller" onScroll={onScroll}>
      <div ref={contentRef}>messages</div>
      <span data-testid="at-end">{String(atEnd)}</span>
      <span data-testid="has-new">{String(hasNew)}</span>
    </div>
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
  it('follows at once what grows as the thread opens, and glides to what grows later', () => {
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
    // At once, before any frame: nothing slides.
    expect(metrics.scrollTop).toBe(900);
    expect(frames).not.toHaveBeenCalled();

    metrics.scrollHeight = 1500;
    now.mockReturnValue(1500);
    act(() => grew?.());
    expect(frames).toHaveBeenCalled();
    now.mockRestore();
  });

  it('stays pinned to the end while the person is at the end, as the content grows', () => {
    render(<Thread />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());

    metrics.scrollHeight = 1200;
    act(() => grew?.());

    // The follower reaches the new end (the scroller's maximum: height less its own).
    expect(metrics.scrollTop).toBe(800);
    expect(atEnd()).toBe('true');
  });

  it('does not pull back a person who scrolled up, and pins again once they are at the end', () => {
    render(<Thread />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());

    // They scroll up to read: the thread stops following, and says so.
    metrics.scrollTop = 200;
    fireEvent.scroll(scroller());
    expect(atEnd()).toBe('false');

    metrics.scrollHeight = 1200;
    act(() => grew?.());
    expect(metrics.scrollTop).toBe(200);
    // What came meanwhile is told, not scrolled to.
    expect(hasNew()).toBe('true');

    // Back at the end, it follows again.
    metrics.scrollTop = 800;
    fireEvent.scroll(scroller());
    expect(atEnd()).toBe('true');
    expect(hasNew()).toBe('false');
    metrics.scrollHeight = 1400;
    act(() => grew?.());
    expect(metrics.scrollTop).toBe(1000);
  });

  it('glides to the end for a message the person sent, even from further up', () => {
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

    metrics.scrollHeight = 1100;
    rerender(<Thread followKey="second" />);

    expect(atEnd()).toBe('true');
    expect(metrics.scrollTop).toBe(700);
  });

  it('never scrolls a person who is reading, whatever arrives', () => {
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
  });
});
