import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChatMessage } from '../../src/components/chat-message.tsx';

afterEach(cleanup);

describe('ChatMessage', () => {
  it("puts the assistant's avatar in a gutter beside its text", () => {
    const { container } = render(
      <ChatMessage author="assistant" avatar={<span>Mascot</span>}>
        An answer
      </ChatMessage>,
    );

    const gutter = container.querySelector('[data-slot="chat-message-avatar"]');
    expect(gutter?.textContent).toBe('Mascot');
    expect(screen.getByText('An answer').closest('[data-slot="chat-message"]')).not.toBeNull();
  });

  it('keeps the gutter empty on the earlier answers, so their text stays in line', () => {
    const { container } = render(
      <ChatMessage author="assistant" avatar={null}>
        An earlier answer
      </ChatMessage>,
    );

    const gutter = container.querySelector('[data-slot="chat-message-avatar"]');
    expect(gutter).not.toBeNull();
    expect(gutter?.childElementCount).toBe(0);
  });

  it('has no gutter without an avatar, nor for a person', () => {
    const { container } = render(
      <>
        <ChatMessage author="assistant">An answer</ChatMessage>
        <ChatMessage author="person" avatar={<span>Ada</span>}>
          A question
        </ChatMessage>
      </>,
    );

    expect(container.querySelector('[data-slot="chat-message-avatar"]')).toBeNull();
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
