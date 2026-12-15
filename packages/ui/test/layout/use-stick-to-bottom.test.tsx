import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
  const { scrollRef, contentRef, atEnd, onScroll } = useStickToBottom(followKey);
  return (
    <div ref={scrollRef} data-testid="scroller" onScroll={onScroll}>
      <div ref={contentRef}>messages</div>
      <span data-testid="at-end">{String(atEnd)}</span>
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

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  // Each frame runs at once: what the hook does per frame, it does here synchronously.
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  Element.prototype.scrollTo = vi.fn(function (this: Element, options: ScrollToOptions) {
    this.scrollTop = options.top ?? 0;
  }) as unknown as typeof Element.prototype.scrollTo;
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
  it('stays pinned to the end while the person is at the end, as the content grows', () => {
    render(<Thread />);
    const metrics = metricsOf(scroller(), {
      scrollHeight: 1000,
      clientHeight: 400,
      scrollTop: 600,
    });
    fireEvent.scroll(scroller());

    metrics.scrollHeight = 1200;
    grew?.();

    expect(metrics.scrollTop).toBe(1200);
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
    grew?.();
    expect(metrics.scrollTop).toBe(200);

    // Back at the end, it follows again.
    metrics.scrollTop = 800;
    fireEvent.scroll(scroller());
    expect(atEnd()).toBe('true');
    metrics.scrollHeight = 1400;
    grew?.();
    expect(metrics.scrollTop).toBe(1400);
  });

  it('glides to a new message with a smooth scroll, once it has been shown', () => {
    const { rerender } = render(<Thread followKey="first" />);
    expect(Element.prototype.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });

    rerender(<Thread followKey="second" />);
    expect(Element.prototype.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });
  });
});
