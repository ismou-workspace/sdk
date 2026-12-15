import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AssistantDock,
  type AssistantDockProps,
  AssistantFab,
} from '../../src/components/assistant-dock.tsx';
import { mountAvatar, update } from '../support/mock-open-bot-avatar.ts';

vi.mock('open-bot-avatar/dom', () => import('../support/mock-open-bot-avatar.ts'));
vi.mock('open-bot-avatar/materials/fluffy', () => import('../support/mock-open-bot-avatar.ts'));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const OPEN_URL = 'https://artemis.example.com/';

function Dock(props: Partial<AssistantDockProps>) {
  return (
    <AssistantDock name="Artemis" openUrl={OPEN_URL} {...props}>
      <iframe title="Artemis, the assistant" />
    </AssistantDock>
  );
}

const frame = () =>
  screen.getByTitle('Artemis, the assistant').closest('[data-slot="assistant-dock-frame"]');
/** The state the button's mascot shows: its last update, or its mount. */
const lastState = () =>
  update.mock.calls.at(-1)?.[0].state ?? mountAvatar.mock.calls.at(-1)?.[1].state;

describe('AssistantDock', () => {
  it('keeps the framed page mounted and hidden while closed, behind the button', () => {
    render(<Dock />);

    expect(frame()?.hasAttribute('hidden')).toBe(true);
    expect(frame()?.className).not.toContain('fixed');
    expect(screen.getByRole('button', { name: 'Ask Artemis' })).toBeTruthy();
  });

  it('covers the window with the frame while open, and hides the button, still mounted', () => {
    render(<Dock open />);

    expect(frame()?.hasAttribute('hidden')).toBe(false);
    expect(frame()?.className).toContain('fixed inset-0 z-50');
    expect(screen.queryByRole('button', { name: 'Ask Artemis' })).toBeNull();
    // Still in the page, its wrapper hidden (a class on the button would win over `hidden`).
    const fab = document.querySelector('[data-slot="assistant-fab"]');
    expect(fab).not.toBeNull();
    expect(fab?.closest('[hidden]')).not.toBeNull();
  });

  it('keeps the same button mounted across open and close', () => {
    const { rerender } = render(<Dock />);
    const fab = document.querySelector('[data-slot="assistant-fab"]');

    rerender(<Dock open />);
    rerender(<Dock />);

    expect(document.querySelector('[data-slot="assistant-fab"]')).toBe(fab);
  });

  it('thinks while the assistant loads, and says when it is unreachable', () => {
    const { rerender } = render(<Dock status="loading" />);
    expect(screen.getByRole('button', { name: 'Ask Artemis' })).toBeTruthy();
    expect(lastState()).toBe('thinking');

    rerender(<Dock status="unreachable" />);
    expect(screen.getByRole('button', { name: 'Unable to reach Artemis' })).toBeTruthy();
    expect(lastState()).toBe('idle');

    rerender(<Dock status="ready" />);
    expect(screen.getByRole('button', { name: 'Ask Artemis' })).toBeTruthy();
    expect(lastState()).toBe('idle');
  });

  it('asks to open the assistant when its button is clicked', () => {
    const onOpen = vi.fn();
    render(<Dock onOpen={onOpen} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ask Artemis' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('asks to open the assistant on Ctrl J and ⌘J, not on J alone', () => {
    const onOpen = vi.fn();
    render(<Dock onOpen={onOpen} />);

    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'J', metaKey: true });
    fireEvent.keyDown(window, { key: 'j' });

    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('is a link to a new tab when the assistant cannot be framed', () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    render(<Dock external />);

    const link = screen.getByRole('link', { name: 'Ask Artemis' });
    expect(link.getAttribute('href')).toBe(OPEN_URL);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(screen.queryByTitle('Artemis, the assistant')).toBeNull();

    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    expect(open).toHaveBeenCalledWith(OPEN_URL, '_blank', 'noopener');
  });
});

describe('AssistantFab', () => {
  it('is a pink mascot button named by its label, its mascot decorative', () => {
    const onClick = vi.fn();
    render(<AssistantFab label="Ask Artemis" onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Ask Artemis' });
    expect(button.getAttribute('data-slot')).toBe('assistant-fab');
    expect(button.className).toContain('fixed');
    expect(button.querySelector('[data-slot="mascot"]')).not.toBeNull();
    // Bare: no disc, no border, no background, no shadow ring: the mascot alone.
    for (const disc of ['rounded-full', 'border', 'bg-card', 'shadow-lg']) {
      expect(button.classList.contains(disc)).toBe(false);
    }
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('opens its link in a new tab when given an address', () => {
    render(<AssistantFab label="Ask Artemis" href={OPEN_URL} />);

    const link = screen.getByRole('link', { name: 'Ask Artemis' });
    expect(link.getAttribute('href')).toBe(OPEN_URL);
    expect(link.getAttribute('target')).toBe('_blank');
  });
});
