import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ChatActivity,
  ChatActivityStep,
  ChatStatus,
  ChatTyping,
} from '../../src/components/chat-activity.tsx';

afterEach(cleanup);

describe('ChatStatus', () => {
  it('shows the step the answer is on, shimmering, beside its mark', () => {
    render(<ChatStatus icon={<span>Mascot</span>}>Searched “weather in Lyon”</ChatStatus>);

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Searched “weather in Lyon”');
    expect(status.querySelector('[data-slot="chat-status-icon"]')?.textContent).toBe('Mascot');
    expect(screen.getByText('Searched “weather in Lyon”').className).toContain('text-shimmer');
  });

  it('shows no mark when it is given none', () => {
    const { container } = render(<ChatStatus>Working</ChatStatus>);

    expect(container.querySelector('[data-slot="chat-status-icon"]')).toBeNull();
  });
});

describe('ChatTyping', () => {
  it('is a bubble of three dots, named for the people who cannot see them', () => {
    const { container } = render(<ChatTyping label="Thinking…" />);

    expect(screen.getByRole('status', { name: 'Thinking…' })).toBeTruthy();
    expect(container.querySelectorAll('[data-slot="chat-typing"] > span')).toHaveLength(3);
  });
});

describe('ChatActivityStep', () => {
  it('lists one step of an answer, with its status', () => {
    const { container } = render(
      <ChatActivity>
        <ChatActivityStep
          icon={null}
          title="Searched “weather in Lyon”"
          status="done"
          at="420 ms"
          duration="940 ms"
        />
        <ChatActivityStep icon={null} at="1,400 ms">
          Sunny on Saturday.
        </ChatActivityStep>
      </ChatActivity>,
    );

    const step = container.querySelector('[data-slot="chat-activity-step"]');
    expect(step?.textContent).toContain('Searched “weather in Lyon”');
    expect(step?.getAttribute('data-status')).toBe('done');
    expect(step?.textContent).toBe('420 msSearched “weather in Lyon”940 ms');
    expect(screen.getAllByRole('listitem')[1]?.textContent).toBe('1,400 msSunny on Saturday.');
  });
});
