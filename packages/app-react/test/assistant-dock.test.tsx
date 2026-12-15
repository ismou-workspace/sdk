import { relayed } from '@ismou-workspace/app-client';
import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  type AssistantEmbedMessage,
  assistantMessage,
  CORE_API_PATHS,
  type Launcher,
  type LauncherAssistant,
} from '@ismou-workspace/contracts';
import { createQueryClient } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AssistantDock } from '../src/assistant/assistant-dock.tsx';
import { useAssistantAction, useAssistantContext } from '../src/assistant/use-assistant.ts';
import { PlatformProvider } from '../src/platform-provider.tsx';

/** The page under test is Drive's, served at the page's origin. */
const ORIGIN = window.location.origin;

const SESSION: AppSessionState = {
  status: 'authenticated',
  appId: 'drive',
  account: {
    id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
  },
  permissions: ['account:read'],
  preferences: { locale: 'en' },
  administrator: false,
  coreUrl: `${ORIGIN}/`,
};

const ARTEMIS: LauncherAssistant = {
  appId: 'artemis',
  name: 'Artemis',
  iconUrl: `${ORIGIN}/artemis${APP_PROTOCOL_PATHS.icon}`,
  embedUrl: `${ORIGIN}/artemis/embed`,
};

function launcherWith(assistant: LauncherAssistant | null, currentId = 'drive'): Launcher {
  return {
    entries: [
      {
        id: currentId,
        kind: 'app',
        name: currentId === 'drive' ? 'Drive' : 'Artemis',
        url: `${ORIGIN}/`,
        iconUrl: `${ORIGIN}${APP_PROTOCOL_PATHS.icon}`,
      },
      {
        id: 'artemis',
        kind: 'app',
        name: 'Artemis',
        url: `${ORIGIN}/artemis`,
        iconUrl: ARTEMIS.iconUrl,
      },
    ],
    assistant,
  };
}

const OpenFolderInput = z.object({ id: z.string() });

function Page({ onOpenFolder }: { onOpenFolder?: (id: string) => void }) {
  useAssistantContext({ title: 'My drive', description: 'The root folder of the drive.' });
  useAssistantAction({
    name: 'open_folder',
    description: 'Opens a folder.',
    input: OpenFolderInput,
    run: ({ id }) => {
      onOpenFolder?.(id);
      return { opened: id };
    },
  });
  return <AssistantDock />;
}

function renderDock(launcher: Launcher, onOpenFolder?: (id: string) => void) {
  stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(SESSION),
    [`GET ${relayed(CORE_API_PATHS.launcher)}`]: () => Response.json(launcher),
  });
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults([], { retry: false });
  return render(
    <QueryClientProvider client={queryClient}>
      <PlatformProvider>
        <p>Signed in</p>
        <button type="button">Before</button>
        <Page onOpenFolder={onOpenFolder} />
      </PlatformProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const findFrame = () => screen.findByTitle('Artemis, the assistant');
const frame = () => screen.getByTitle('Artemis, the assistant') as HTMLIFrameElement;

/** The embed posts a message to the page, from `source`. */
function fromEmbed(
  message: AssistantEmbedMessage,
  source: Window | null = frame().contentWindow,
  origin = ORIGIN,
) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data: message, origin, source }));
  });
}

describe('AssistantDock', () => {
  it('loads the frame with the app, sandboxed and hidden until the assistant opens', async () => {
    renderDock(launcherWith(ARTEMIS));
    await findFrame();

    expect(frame().getAttribute('src')).toBe(ARTEMIS.embedUrl);
    expect(frame().closest('[data-slot="assistant-dock-frame"]')?.hasAttribute('hidden')).toBe(
      true,
    );
    expect(frame().getAttribute('allow')).toBe('microphone; clipboard-write');
    expect(frame().getAttribute('sandbox')?.split(' ')).toEqual([
      'allow-scripts',
      'allow-same-origin',
      'allow-forms',
      'allow-popups',
      'allow-popups-to-escape-sandbox',
      'allow-downloads',
    ]);
    expect(screen.getByRole('button', { name: 'Ask Artemis' })).toBeTruthy();
  });

  it('answers the embed’s ready with this app and what the page shows', async () => {
    renderDock(launcherWith(ARTEMIS));
    await findFrame();
    const post = vi.spyOn(frame().contentWindow as Window, 'postMessage');

    fromEmbed(assistantMessage({ type: 'ready' }));

    expect(post).toHaveBeenNthCalledWith(
      1,
      assistantMessage({
        type: 'hello',
        host: { appId: 'drive', name: 'Drive', url: `${ORIGIN}/` },
        title: document.title,
      }),
      ORIGIN,
    );
    expect(post).toHaveBeenNthCalledWith(
      2,
      assistantMessage({
        type: 'context',
        context: {
          title: 'My drive',
          description: 'The root folder of the drive.',
          entities: [],
          actions: [
            {
              name: 'open_folder',
              description: 'Opens a folder.',
              inputSchema: expect.objectContaining({
                type: 'object',
                properties: { id: { type: 'string' } },
              }),
            },
          ],
        },
      }),
      ORIGIN,
    );
    expect(screen.getByRole('button', { name: 'Ask Artemis' })).toBeTruthy();
  });

  it('runs the page’s actions for the embed, its input checked', async () => {
    const onOpenFolder = vi.fn();
    renderDock(launcherWith(ARTEMIS), onOpenFolder);
    await findFrame();
    const post = vi.spyOn(frame().contentWindow as Window, 'postMessage');
    fromEmbed(assistantMessage({ type: 'ready' }));

    fromEmbed(
      assistantMessage({
        type: 'run-action',
        callId: 'c1',
        action: 'open_folder',
        input: { id: 'f1' },
      }),
    );
    fromEmbed(
      assistantMessage({
        type: 'run-action',
        callId: 'c2',
        action: 'open_folder',
        input: { id: 3 },
      }),
    );

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        assistantMessage({
          type: 'action-result',
          callId: 'c1',
          ok: true,
          output: { opened: 'f1' },
        }),
        ORIGIN,
      ),
    );
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'action-result', callId: 'c2', ok: false }),
        ORIGIN,
      ),
    );
    expect(onOpenFolder).toHaveBeenCalledExactlyOnceWith('f1');
  });

  it('trusts its frame only, from the embed’s origin', async () => {
    renderDock(launcherWith(ARTEMIS));
    await findFrame();
    const post = vi.spyOn(frame().contentWindow as Window, 'postMessage');

    fromEmbed(assistantMessage({ type: 'ready' }), window);
    fromEmbed(assistantMessage({ type: 'ready' }), frame().contentWindow, 'https://evil.test');

    expect(post).not.toHaveBeenCalled();
  });

  it('opens the frame on Ctrl J, the open sent once the embed is ready, and gives the focus back when it closes', async () => {
    renderDock(launcherWith(ARTEMIS));
    await findFrame();
    const post = vi.spyOn(frame().contentWindow as Window, 'postMessage');
    const before = screen.getByRole('button', { name: 'Before' });
    before.focus();

    // Asked for before the embed is ready, the open is sent once it is.
    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    expect(post).not.toHaveBeenCalled();
    fromEmbed(assistantMessage({ type: 'ready' }));
    expect(post).toHaveBeenLastCalledWith(assistantMessage({ type: 'open' }), ORIGIN);
    expect(frame().closest('[data-slot="assistant-dock-frame"]')?.hasAttribute('hidden')).toBe(
      false,
    );
    expect(screen.queryByRole('button', { name: 'Ask Artemis' })).toBeNull();

    fromEmbed(assistantMessage({ type: 'close' }));
    expect(frame().closest('[data-slot="assistant-dock-frame"]')?.hasAttribute('hidden')).toBe(
      true,
    );
    expect(document.activeElement).toBe(before);
  });

  it('opens the frame from the button', async () => {
    renderDock(launcherWith(ARTEMIS));
    await findFrame();
    const post = vi.spyOn(frame().contentWindow as Window, 'postMessage');
    fromEmbed(assistantMessage({ type: 'ready' }));

    fireEvent.click(screen.getByRole('button', { name: 'Ask Artemis' }));

    expect(post).toHaveBeenLastCalledWith(assistantMessage({ type: 'open' }), ORIGIN);
  });

  it('says the assistant can’t be reached when it isn’t ready in time, and loads it again when asked', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderDock(launcherWith(ARTEMIS));
    await findFrame();
    const first = frame();

    act(() => vi.advanceTimersByTime(10_000));
    fireEvent.click(screen.getByRole('button', { name: 'Unable to reach Artemis' }));

    expect(frame()).not.toBe(first);
    expect(frame().closest('[data-slot="assistant-dock-frame"]')?.hasAttribute('hidden')).toBe(
      true,
    );
  });

  it('closes the frame opened while loading when the assistant is unreachable in time', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderDock(launcherWith(ARTEMIS));
    await findFrame();
    const section = () => frame().closest('[data-slot="assistant-dock-frame"]');

    fireEvent.click(screen.getByRole('button', { name: 'Ask Artemis' }));
    expect(section()?.hasAttribute('hidden')).toBe(false);

    act(() => vi.advanceTimersByTime(10_000));

    // The transparent frame is gone: the page is clickable, and the button says what happened.
    expect(section()?.hasAttribute('hidden')).toBe(true);
    expect(screen.getByRole('button', { name: 'Unable to reach Artemis' })).toBeTruthy();
  });

  it('gives the focus back to the same button that opened the frame from the keyboard', async () => {
    renderDock(launcherWith(ARTEMIS));
    await findFrame();
    fromEmbed(assistantMessage({ type: 'ready' }));
    const fab = screen.getByRole('button', { name: 'Ask Artemis' });
    fab.focus();

    fireEvent.keyDown(fab, { key: 'j', ctrlKey: true });
    expect(frame().closest('[data-slot="assistant-dock-frame"]')?.hasAttribute('hidden')).toBe(
      false,
    );

    fromEmbed(assistantMessage({ type: 'close' }));

    expect(document.activeElement).toBe(fab);
    expect(screen.getByRole('button', { name: 'Ask Artemis' })).toBe(fab);
  });

  it('is a link to a new tab when the assistant lives on another site', async () => {
    renderDock(launcherWith({ ...ARTEMIS, embedUrl: 'https://artemis.elsewhere.test/embed' }));

    const link = await screen.findByRole('link', { name: /Ask Artemis/ });
    expect(link.getAttribute('href')).toBe(`${ORIGIN}/artemis`);
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('shows nothing without an assistant, or in the assistant itself', async () => {
    const { unmount } = renderDock(launcherWith(null));
    expect(await screen.findByText('Signed in')).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByTitle('Artemis, the assistant')).toBeNull();
    unmount();

    renderDock(launcherWith(ARTEMIS, 'artemis'));
    expect(await screen.findByText('Signed in')).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByTitle('Artemis, the assistant')).toBeNull();
  });
});

describe('the assistant hooks', () => {
  it('cost nothing outside a platform provider', () => {
    function Lone() {
      useAssistantContext({ title: 'Alone' });
      useAssistantAction({
        name: 'noop',
        description: 'Does nothing.',
        input: z.object({}),
        run: () => null,
      });
      return <p>Alone</p>;
    }
    render(<Lone />);
    expect(screen.getByText('Alone')).toBeTruthy();
  });
});
