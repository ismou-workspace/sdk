import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistantDock, type AssistantDockStatus } from '../../src/components/assistant-dock.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const OPEN_URL = 'https://artemis.example.com/';

function Dock({
  status,
  onRetry,
  onFocusRequest,
  external,
}: {
  status?: AssistantDockStatus;
  onRetry?: () => void;
  onFocusRequest?: () => void;
  external?: boolean;
}) {
  return (
    <AssistantDock
      name="Artemis"
      openUrl={OPEN_URL}
      external={external}
      status={status}
      onRetry={onRetry}
      onFocusRequest={onFocusRequest}
    >
      <iframe title="Artemis, the assistant" />
    </AssistantDock>
  );
}

const frameBox = () =>
  screen.getByTitle('Artemis, the assistant').closest('[data-slot="assistant-dock-frame"]');

describe('AssistantDock', () => {
  it('stands for the assistant with a bar while its page loads, keeping the frame', () => {
    render(<Dock status="loading" />);

    expect(screen.getByRole('region', { name: 'Artemis, the assistant' })).toBeTruthy();
    expect(screen.getByLabelText('Loading Artemis')).toBeTruthy();
    const input = screen.getByPlaceholderText('Ask Artemis…') as HTMLTextAreaElement;
    expect(input.disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true);
    // Loading, the frame is there, out of sight.
    expect(frameBox()?.className).toContain('invisible');
  });

  it('shows the frame alone once the page is ready', () => {
    render(<Dock status="ready" />);

    expect(frameBox()?.className).not.toContain('invisible');
    expect(screen.queryByPlaceholderText('Ask Artemis…')).toBeNull();
  });

  it('says when the assistant is not answering, with a retry', () => {
    const onRetry = vi.fn();
    render(<Dock status="unreachable" onRetry={onRetry} />);

    expect(screen.getByRole('alert').textContent).toContain('Unable to reach Artemis');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('asks for the focus on Ctrl J and ⌘J', () => {
    const onFocusRequest = vi.fn();
    render(<Dock status="ready" onFocusRequest={onFocusRequest} />);

    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'J', metaKey: true });
    fireEvent.keyDown(window, { key: 'j' });

    expect(onFocusRequest).toHaveBeenCalledTimes(2);
  });

  it('is a link to a new tab when the assistant cannot be framed', () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    render(<Dock external />);

    const link = screen.getByRole('link', { name: /Ask Artemis/ });
    expect(link.getAttribute('href')).toBe(OPEN_URL);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(screen.queryByTitle('Artemis, the assistant')).toBeNull();

    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    expect(open).toHaveBeenCalledWith(OPEN_URL, '_blank', 'noopener');
  });
});
