import './support.ts';
import { relayed } from '@ismou-workspace/app-client';
import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  BAR_BRIDGE_CHANNEL,
  type BarEmbedMessage,
  barMessage,
  CORE_API_PATHS,
  DEFAULT_PREFERENCES,
  type Launcher,
} from '@ismou-workspace/contracts';
import { createQueryClient, navigateToUrl } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppBar, type AppBarProps } from '../src/bar/app-bar.tsx';
import { useOpenBar } from '../src/bar/bar-context.ts';
import { BAR_PRELOAD_DELAY_MS, BAR_READY_TIMEOUT_MS } from '../src/bar/bar-provider.tsx';
import {
  usePageAction,
  usePageCommands,
  usePageContext,
  usePageLocalSearch,
} from '../src/bar/use-page.ts';
import { PlatformProvider } from '../src/platform-provider.tsx';

vi.mock('@ismou-workspace/web-kit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ismou-workspace/web-kit')>()),
  navigateToUrl: vi.fn(),
}));

/** The page under test is Drive's, served at the page's origin. */
const ORIGIN = window.location.origin;
const BAR_URL = `${ORIGIN}/bar`;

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
  preferences: DEFAULT_PREFERENCES,
  administrator: false,
  coreUrl: `${ORIGIN}/`,
};

const launcher = (barUrl = BAR_URL): Launcher => ({
  entries: [
    {
      id: 'drive',
      kind: 'app',
      name: 'Drive',
      url: `${ORIGIN}/`,
      iconUrl: `${ORIGIN}${APP_PROTOCOL_PATHS.icon}`,
      tint: 'butter',
      hasSettings: false,
    },
  ],
  bar: { url: barUrl },
  administers: false,
  opens: [],
});

const onOpenFolder = vi.fn();
const onEmptyTrash = vi.fn();
const onAdd = vi.fn();
const OpenFolderInput = z.object({ id: z.string() });

function Page(props: AppBarProps) {
  const openBar = useOpenBar();
  const { pathname } = useLocation();
  usePageContext({ title: 'My drive', description: 'The root folder of the drive.' });
  usePageAction({
    name: 'open_folder',
    description: 'Opens a folder.',
    input: OpenFolderInput,
    run: ({ id }) => {
      onOpenFolder(id);
      return { opened: id };
    },
    describe: ({ id }) => ({
      label: `Opened ${id}`,
      undo: { action: 'open_folder', input: { id: 'root' } },
    }),
  });
  usePageCommands([
    { name: 'empty_trash', icon: 'trash', label: 'Empty the trash', run: onEmptyTrash },
    {
      name: 'new_folder',
      icon: 'folder-plus',
      label: 'New folder',
      match: (text) => (text.startsWith('trip') ? { label: `Make “${text}”` } : null),
      run: () => undefined,
    },
  ]);
  usePageLocalSearch((query) => ({
    locked: false,
    results: [{ title: `Found ${query}`, path: '/found' }],
  }));
  return (
    <>
      <p>{pathname}</p>
      <button type="button" onClick={() => openBar({ mode: 'ask', text: 'About these' })}>
        Ask about it
      </button>
      <AppBar add={{ label: 'New', onAct: onAdd }} {...props} />
    </>
  );
}

function renderBar({
  answer = () => Response.json(launcher()),
  ...props
}: AppBarProps & { answer?: () => Response | Promise<Response> } = {}) {
  stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(SESSION),
    [`GET ${relayed(CORE_API_PATHS.launcher)}`]: answer,
  });
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults([], { retry: false });
  const router = createMemoryRouter([{ path: '*', element: <Page {...props} /> }]);
  render(
    <QueryClientProvider client={queryClient}>
      <PlatformProvider live={false}>
        <RouterProvider router={router} />
      </PlatformProvider>
    </QueryClientProvider>,
  );
}

const field = () => screen.findByRole<HTMLInputElement>('textbox');
const frame = () => screen.queryByTitle<HTMLIFrameElement>('Search and Artemis');
const dialog = () => frame()?.closest('dialog');
const loadedFrame = () =>
  waitFor(() => {
    const element = frame();
    expect(element).not.toBeNull();
    return element as HTMLIFrameElement;
  });

/** What the page posted to its frame, from the moment this is called. */
function listen(element: HTMLIFrameElement) {
  const post = vi.spyOn(element.contentWindow as Window, 'postMessage');
  return () => post.mock.calls.map(([message]) => message as Record<string, unknown>);
}

function fromEmbed(
  message: Record<string, unknown> & { type: BarEmbedMessage['type'] },
  { source = frame()?.contentWindow, origin = ORIGIN } = {},
) {
  act(() => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: barMessage(message as never),
        origin,
        source: source ?? null,
      }),
    );
  });
}

/** Opens the bar by a click and has the core's page say it is ready. */
async function openReady() {
  const input = await field();
  await waitFor(() => expect(screen.getByRole('button', { name: /Drive/ })).toBeDefined());
  input.focus();
  fireEvent.click(input);
  const posted = listen(await loadedFrame());
  fromEmbed({ type: 'ready' });
  await waitFor(() => expect(dialog()?.open).toBe(true));
  return posted;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('AppBar', () => {
  it('is drawn closed, its frame loaded two seconds later, hidden', async () => {
    renderBar();
    expect(await field()).toHaveProperty('disabled', false);
    expect(frame()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    expect(onAdd).toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(BAR_PRELOAD_DELAY_MS));
    const element = await loadedFrame();
    expect(element.getAttribute('src')).toBe(BAR_URL);
    expect(element.getAttribute('allow')).toBe('microphone; clipboard-write');
    expect(element.getAttribute('sandbox')?.split(' ')).toContain(
      'allow-top-navigation-by-user-activation',
    );
    expect(dialog()?.open).toBe(false);
  });

  it('loads its frame as soon as the pointer comes over it', async () => {
    renderBar();
    const input = await field();
    await waitFor(() => expect(screen.getByRole('button', { name: /Drive/ })).toBeDefined());
    fireEvent.pointerEnter(input.closest('search')?.parentElement as HTMLElement);
    await loadedFrame();
    expect(dialog()?.open).toBe(false);
  });

  it('shows what takes its place', async () => {
    renderBar({ instead: <p>2 selected</p> });
    expect(await screen.findByText('2 selected')).toBeDefined();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('keeps the text until the core’s page is ready, then says hello, the context and open', async () => {
    renderBar();
    const input = await field();
    await waitFor(() => expect(screen.getByRole('button', { name: /Drive/ })).toBeDefined());
    fireEvent.change(input, { target: { value: 'tax' } });
    const element = await loadedFrame();
    const posted = listen(element);
    expect(input.value).toBe('tax');
    expect(dialog()?.open).toBe(false);

    fromEmbed({ type: 'ready' });
    await waitFor(() => expect(dialog()?.open).toBe(true));
    expect(posted().map((message) => message.type)).toEqual(['hello', 'context', 'open']);
    expect(posted()[0]).toMatchObject({
      channel: BAR_BRIDGE_CHANNEL,
      host: { appId: 'drive', name: 'Drive' },
    });
    expect(posted()[1]).toMatchObject({
      context: {
        title: 'My drive',
        localSearch: true,
        actions: [{ name: 'open_folder' }],
        commands: [{ name: 'empty_trash', label: 'Empty the trash' }],
      },
    });
    expect(posted()[2]).toMatchObject({ mode: 'search', text: 'tax', attach: [] });
    expect(input.value).toBe('');
    expect(input.closest('.invisible')).not.toBeNull();
  });

  it('opens from elsewhere, with its words', async () => {
    renderBar();
    await field();
    await waitFor(() => expect(screen.getByRole('button', { name: /Drive/ })).toBeDefined());
    fireEvent.click(screen.getByRole('button', { name: 'Ask about it' }));
    const posted = listen(await loadedFrame());
    fromEmbed({ type: 'ready' });
    await waitFor(() =>
      expect(posted().at(-1)).toMatchObject({ type: 'open', mode: 'ask', text: 'About these' }),
    );
  });

  it('runs what the core’s page asks: actions, commands, its own search, a path', async () => {
    renderBar();
    const posted = await openReady();

    fromEmbed({ type: 'run-action', callId: '1', action: 'open_folder', input: { id: 'a' } });
    await waitFor(() =>
      expect(posted().at(-1)).toMatchObject({
        type: 'action-result',
        callId: '1',
        ok: true,
        output: { opened: 'a' },
        label: 'Opened a',
        undo: { action: 'open_folder', input: { id: 'root' } },
      }),
    );

    fromEmbed({ type: 'run-action', callId: '2', action: 'open_folder', input: { id: 2 } });
    await waitFor(() => expect(posted().at(-1)).toMatchObject({ callId: '2', ok: false }));

    fromEmbed({ type: 'run-command', callId: '3', command: 'empty_trash' });
    await waitFor(() => expect(posted().at(-1)).toMatchObject({ callId: '3', ok: true }));
    expect(onEmptyTrash).toHaveBeenCalledWith('');

    fromEmbed({ type: 'local-search', callId: '4', query: 'trip' });
    expect(posted().at(-1)).toMatchObject({
      type: 'local-results',
      callId: '4',
      locked: false,
      results: [
        { title: 'Make “trip”', command: 'new_folder', icon: 'folder-plus' },
        { title: 'Found trip', path: '/found' },
      ],
    });

    fromEmbed({ type: 'navigate', path: '/trash' });
    expect(await screen.findByText('/trash')).toBeDefined();
    expect(dialog()?.open).toBe(false);
  });

  it('closes and gives the focus back', async () => {
    renderBar();
    await openReady();
    fromEmbed({ type: 'close' });
    await waitFor(() => expect(dialog()?.open).toBe(false));
    expect(document.activeElement).toBe(await field());
  });

  it('ignores a message from another origin or window', async () => {
    renderBar();
    await openReady();
    const close = { type: 'close' as const };
    fromEmbed(close, { origin: 'https://evil.example' });
    fromEmbed(close, { source: window });
    expect(dialog()?.open).toBe(true);
  });

  it('takes away a page that doesn’t answer in ten seconds, and tries again', async () => {
    renderBar();
    const input = await field();
    await waitFor(() => expect(screen.getByRole('button', { name: /Drive/ })).toBeDefined());
    fireEvent.change(input, { target: { value: 'tax' } });
    await loadedFrame();

    await act(() => vi.advanceTimersByTimeAsync(BAR_READY_TIMEOUT_MS));
    expect(screen.getByText('Artemis isn’t responding')).toBeDefined();
    expect(frame()).toBeNull();
    expect(input.value).toBe('tax');

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await loadedFrame();
    expect(screen.queryByText('Artemis isn’t responding')).toBeNull();
    fromEmbed({ type: 'ready' });
    await waitFor(() => expect(dialog()?.open).toBe(true));
  });

  it('is a link to the core’s page when the two aren’t one site', async () => {
    renderBar({ answer: () => Response.json(launcher('https://core.example/bar')) });
    const input = await field();
    await waitFor(() => expect(screen.getByRole('button', { name: /Drive/ })).toBeDefined());
    fireEvent.click(input);
    fireEvent.change(input, { target: { value: 'tax return' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    expect(navigateToUrl).toHaveBeenCalledWith('https://core.example/bar?q=tax+return');
    await act(() => vi.advanceTimersByTimeAsync(BAR_PRELOAD_DELAY_MS));
    expect(frame()).toBeNull();
  });

  it('says so when the core doesn’t answer, the launcher showing this app alone', async () => {
    renderBar({ answer: () => new Response(null, { status: 502 }) });
    const input = await field();
    await waitFor(() => expect(input.disabled).toBe(true));
    expect(input.placeholder).toBe('Search isn’t available right now');
    fireEvent.keyDown(screen.getByRole('button', { name: /Drive/ }), { key: 'Enter' });
    expect(await screen.findAllByRole('menuitem')).toHaveLength(1);
  });
});
