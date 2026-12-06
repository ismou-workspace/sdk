import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ChatActivity, ChatActivityStep } from '../../src/components/chat-activity.tsx';

afterEach(cleanup);

describe('ChatActivity', () => {
  it('tells what it is doing under its line while it goes on', () => {
    const { rerender } = render(
      <ChatActivity title="Working 5s" active current="Searched “weather in Lyon”">
        <ChatActivityStep icon={null} title="Searched “weather in Lyon”" status="running" />
      </ChatActivity>,
    );

    expect(screen.getByRole('button').textContent).toContain('Working 5s');
    expect(document.querySelector('[data-slot="chat-activity-current"]')?.textContent).toBe(
      'Searched “weather in Lyon”',
    );

    rerender(
      <ChatActivity title="Worked for 1m 32s" current="Searched “weather in Lyon”">
        <ChatActivityStep icon={null} title="Searched “weather in Lyon”" status="done" />
      </ChatActivity>,
    );
    expect(screen.getByRole('button').textContent).toContain('Worked for 1m 32s');
    expect(document.querySelector('[data-slot="chat-activity-current"]')).toBeNull();
  });
});
