import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ChatThread } from '../../src/layout/chat-thread.tsx';

afterEach(cleanup);

// jsdom lays nothing out, and has no scrolling to follow the end with.
beforeAll(() => {
  Element.prototype.scrollTo = vi.fn();
});

describe('ChatThread', () => {
  it('stands its intro and the composer together before the first message', () => {
    const { container } = render(
      <ChatThread intro={<p>How can I help?</p>} composer={<textarea aria-label="Message" />} />,
    );

    const thread = container.querySelector('[data-slot="chat-thread"]');
    expect(thread?.hasAttribute('data-empty')).toBe(true);
    const intro = screen.getByText('How can I help?');
    const composer = screen.getByRole('textbox', { name: 'Message' });
    expect(intro.compareDocumentPosition(composer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('puts its intro footer under the composer', () => {
    render(
      <ChatThread
        intro={<p>How can I help?</p>}
        introFooter={<p>Recent conversations</p>}
        composer={<textarea aria-label="Message" />}
      />,
    );

    const composer = screen.getByRole('textbox', { name: 'Message' });
    const footer = screen.getByText('Recent conversations');
    expect(
      composer.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows the messages, then the composer, once the conversation started', () => {
    const { container } = render(
      <ChatThread composer={<textarea aria-label="Message" />}>
        <p>Hello</p>
      </ChatThread>,
    );

    expect(container.querySelector('[data-slot="chat-thread"]')?.hasAttribute('data-empty')).toBe(
      false,
    );
    expect(screen.getByText('Hello')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeTruthy();
  });

  it('keeps its header sticky above the messages, in the scrolling thread', () => {
    render(
      <ChatThread header={<p>Ada, the gardener</p>} composer={<textarea aria-label="Message" />}>
        <p>Hello</p>
      </ChatThread>,
    );

    const header = screen.getByText('Ada, the gardener');
    const message = screen.getByText('Hello');
    expect(header.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const sticky = header.closest('[data-slot="chat-thread-header"]');
    expect(sticky?.className).toContain('sticky');
    expect(sticky?.className).toContain('top-0');
    expect(sticky?.className).toContain('from-panel');
    expect(sticky?.closest('.overflow-y-auto')).not.toBeNull();
  });

  it('keeps its composer sticky to the bottom of the thread, the messages under it', () => {
    const { container } = render(
      <ChatThread composer={<textarea aria-label="Message" />}>
        <p>Hello</p>
      </ChatThread>,
    );

    const footer = container.querySelector('[data-slot="chat-thread-composer"]');
    expect(footer?.className).toContain('sticky');
    expect(footer?.className).toContain('bottom-0');
    expect(footer?.contains(screen.getByRole('textbox', { name: 'Message' }))).toBe(true);
    expect(footer?.closest('.overflow-y-auto')).not.toBeNull();
  });

  it('keeps a reader where they are, and tells them, once, what arrives under them', () => {
    class Observer {
      static last: (() => void) | undefined;
      constructor(callback: () => void) {
        Observer.last = callback;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', Observer);
    const { container, rerender } = render(
      <ChatThread arrivalKey={1} composer={<textarea aria-label="Message" />}>
        <p>Hello</p>
      </ChatThread>,
    );
    const scroller = container.querySelector('[data-slot="chat-thread-scroller"]') as HTMLElement;
    Object.defineProperties(scroller, {
      scrollHeight: { configurable: true, value: 2000 },
      clientHeight: { configurable: true, value: 400 },
    });
    scroller.scrollTop = 1600;
    fireEvent.scroll(scroller);
    scroller.scrollTop = 500;
    fireEvent.scroll(scroller);
    expect(screen.getByRole('button', { name: 'Scroll to the latest message' })).toBeTruthy();
    expect(container.querySelector('[data-slot="chat-thread-new"]')).toBeNull();

    act(() => Observer.last?.());
    rerender(
      <ChatThread arrivalKey={2} composer={<textarea aria-label="Message" />}>
        <p>Hello</p>
      </ChatThread>,
    );

    expect(container.querySelector('[data-slot="chat-thread-new"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'New messages: scroll to the latest' })).toBeTruthy();
    vi.unstubAllGlobals();
  });
});
