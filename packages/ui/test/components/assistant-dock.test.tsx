import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistantDock, type AssistantDockStatus } from '../../src/components/assistant-dock.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const OPEN_URL = 'https://artemis.example.com/';

function Dock({
  status,
  onIntent,
  onRetry,
  external,
}: {
  status?: AssistantDockStatus;
  onIntent?: () => void;
  onRetry?: () => void;
  external?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <AssistantDock
      name="Artemis"
      iconUrl="https://artemis.example.com/icon.svg"
      open={open}
      onOpenChange={setOpen}
      openUrl={OPEN_URL}
      external={external}
      status={status}
      onIntent={onIntent}
      onRetry={onRetry}
    >
      <iframe title="Artemis, the assistant" />
    </AssistantDock>
  );
}

const bar = () => screen.getByRole('button', { name: /Ask Artemis/ });
const panel = () => screen.queryByRole('region', { name: 'Artemis, the assistant' });

describe('AssistantDock', () => {
  it('opens a panel from its bar, keeping the frame mounted while closed', () => {
    const onIntent = vi.fn();
    render(<Dock onIntent={onIntent} />);

    expect(bar().getAttribute('aria-expanded')).toBe('false');
    expect(bar().getAttribute('aria-keyshortcuts')).toBe('Control+J');
    expect(panel()).toBeNull();
    // Closed, the frame is kept (hidden), so its page goes on as it is.
    expect(screen.getByTitle('Artemis, the assistant', { exact: true })).toBeTruthy();

    fireEvent.click(bar());

    expect(onIntent).toHaveBeenCalled();
    expect(bar().getAttribute('aria-expanded')).toBe('true');
    const region = panel() as HTMLElement;
    expect(bar().getAttribute('aria-controls')).toBe(region.id);
    const openIn = within(region).getByRole('link', { name: 'Open in Artemis' });
    expect(openIn.getAttribute('href')).toBe(OPEN_URL);
    expect(openIn.getAttribute('target')).toBe('_blank');
    expect(within(region).getByTitle('Artemis, the assistant')).toBeTruthy();
  });

  it('puts the focus in its frame when it opens', async () => {
    render(<Dock />);

    fireEvent.click(bar());

    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTitle('Artemis, the assistant')),
    );
  });

  it('closes on its button and on Escape, giving the focus back to the bar', () => {
    render(<Dock />);

    fireEvent.click(bar());
    fireEvent.click(screen.getByRole('button', { name: 'Close the assistant' }));
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(bar());

    fireEvent.click(bar());
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close the assistant' }), {
      key: 'Escape',
    });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(bar());
  });

  it('opens and closes on Ctrl J and ⌘J', () => {
    const onIntent = vi.fn();
    render(<Dock onIntent={onIntent} />);

    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    expect(panel()).not.toBeNull();
    expect(onIntent).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'J', metaKey: true });
    expect(panel()).toBeNull();

    // Another letter, or Shift, is left to the page.
    fireEvent.keyDown(window, { key: 'j', ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(panel()).toBeNull();
  });

  it('shows the page loading, then failing, with a retry', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Dock status="loading" />);
    fireEvent.click(bar());
    expect(screen.getByLabelText('Loading Artemis')).toBeTruthy();

    rerender(<Dock status="unreachable" onRetry={onRetry} />);
    expect(screen.getByText('Unable to reach Artemis')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('is a link to a new tab when the assistant cannot be framed', () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    render(<Dock external />);

    const link = screen.getByRole('link', { name: /Ask Artemis/ });
    expect(link.getAttribute('href')).toBe(OPEN_URL);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(screen.queryByRole('button', { name: /Ask Artemis/ })).toBeNull();
    expect(screen.queryByTitle('Artemis, the assistant')).toBeNull();

    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    expect(open).toHaveBeenCalledWith(OPEN_URL, '_blank', 'noopener');
  });

  it('is a sheet on small screens, which leaves the page usable', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(<Dock />);

    fireEvent.click(bar());
    const sheet = screen.getByRole('dialog', { name: 'Artemis' });
    expect(within(sheet).getByRole('link', { name: 'Open in Artemis' })).toBeTruthy();
    expect(within(sheet).getByTitle('Artemis, the assistant')).toBeTruthy();
    // Not modal: the bar stays reachable.
    expect(bar().closest('[aria-hidden="true"]')).toBeNull();
  });
});
