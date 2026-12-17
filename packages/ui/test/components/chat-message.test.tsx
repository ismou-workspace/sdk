import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChatBubble, ChatMessage, ChatReply } from '../../src/components/chat-message.tsx';

afterEach(cleanup);

describe('ChatBubble and ChatReply', () => {
  it("draws a person's text in a bubble of the primary, lines kept, all four corners equal", () => {
    render(<ChatBubble>Line one{'\n'}line two</ChatBubble>);

    const bubble = screen.getByText(/Line one/);
    expect(bubble.className).toContain('bg-primary');
    expect(bubble.className).toContain('text-primary-foreground');
    expect(bubble.className).toContain('whitespace-pre-wrap');
    expect(bubble.className).toContain('rounded-full');
    expect(bubble.className).not.toContain('rounded-br-sm');
    expect(bubble.className).not.toContain('rounded-bl-sm');
    expect(bubble.className).not.toContain('rounded-tl-sm');
    expect(bubble.className).toContain('self-end');
  });

  it('rises out of the composer only when it is the one just sent', () => {
    const { rerender } = render(<ChatBubble>Sent now</ChatBubble>);
    expect(screen.getByText('Sent now').className).not.toContain('animate-bubble-from-composer');
    rerender(<ChatBubble arriving>Sent now</ChatBubble>);
    expect(screen.getByText('Sent now').className).toContain('animate-bubble-from-composer');
  });

  it("draws each of the assistant's bubbles flat and grey, with no border and no shadow", () => {
    const { container } = render(
      <ChatReply className="p-0">
        <table />
      </ChatReply>,
    );

    const reply = container.querySelector('[data-slot="chat-reply"]') as HTMLElement;
    expect(reply.classList.contains('bg-muted')).toBe(true);
    expect(reply.className).toContain('text-foreground');
    expect(reply.className).toContain('rounded-full');
    expect(reply.className).not.toContain('rounded-bl-sm');
    expect(reply.className).not.toContain('rounded-br-sm');
    expect(reply.classList.contains('border')).toBe(false);
    expect(reply.className).not.toContain('shadow');
    expect(reply.className).not.toContain('bg-card');
    // Its own classes win, as the other components' do.
    expect(reply.className).toContain('p-0');
  });

  it('sizes both kinds of bubble to their content, up to most of the column', () => {
    const { container } = render(
      <>
        <ChatBubble>A question</ChatBubble>
        <ChatReply>An answer</ChatReply>
      </>,
    );

    for (const bubble of container.querySelectorAll(
      '[data-slot="chat-bubble"], [data-slot="chat-reply"]',
    )) {
      expect(bubble.className).toContain('max-w-bubble');
    }
  });
});

describe('ChatMessage', () => {
  it('has no avatar gutter: an assistant message is its bubbles alone, across the start side', () => {
    const { container } = render(
      <ChatMessage author="assistant">
        <ChatReply>An answer</ChatReply>
      </ChatMessage>,
    );

    expect(container.querySelector('[data-slot="chat-message-avatar"]')).toBeNull();
    expect(container.querySelector('[data-slot="chat-message-row"]')).toBeNull();
    expect(screen.getByText('An answer').closest('[data-slot="chat-message"]')).not.toBeNull();
  });

  it("puts a person's message on the end side", () => {
    const { container } = render(
      <ChatMessage author="person">
        <ChatBubble>A question</ChatBubble>
      </ChatMessage>,
    );

    expect(container.querySelector('[data-slot="chat-message"]')?.className).toContain('items-end');
  });
});

describe('ChatMessage highlighted', () => {
  it('rings the message people came to, and only that one', () => {
    const { container } = render(
      <>
        <ChatMessage author="person" highlighted>
          Found
        </ChatMessage>
        <ChatMessage author="assistant">Other</ChatMessage>
      </>,
    );

    const [found, other] = container.querySelectorAll('[data-slot="chat-message"]');
    expect(found?.getAttribute('data-highlighted')).toBe('true');
    expect(found?.className).toContain('data-[highlighted]:outline-ring/50');
    expect(other?.hasAttribute('data-highlighted')).toBe(false);
  });
});
