import './support.ts';
import { relayed } from '@ismou-workspace/app-client';
import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  CORE_CHANGE_PATHS,
  DEFAULT_PREFERENCES,
  type Launcher,
  type NotificationNotice,
} from '@ismou-workspace/contracts';
import { createQueryClient, navigateToUrl } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppBar } from '../src/bar/app-bar.tsx';
import { BACK_ONLINE_MS } from '../src/offline/use-connection.ts';
import { PlatformProvider } from '../src/platform-provider.tsx';
import { usePlatformShortcuts } from '../src/shortcuts/use-platform-shortcuts.ts';
import { UNDO_DEPTH } from '../src/undo/undo-stack.ts';
import { useUndoable } from '../src/undo/use-undoable.ts';

vi.mock('@ismou-workspace/web-kit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ismou-workspace/web-kit')>()),
  navigateToUrl: vi.fn(),
}));

const ORIGIN = window.location.origin;

const session = (preferences = DEFAULT_PREFERENCES): AppSessionState => ({
  status: 'authenticated',
  appId: 'mail',
  account: {
    id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
  },
  permissions: ['account:read'],
  preferences,
  administrator: false,
  coreUrl: `${ORIGIN}/`,
});

const entry = (id: string, name: string, url: string, goKey: string) => ({
  id,
  kind: 'app' as const,
  name,
  url,
  iconUrl: `${url}icon.svg`,
  tint: null,
  goKey,
  hasSettings: false,
});

const launcher: Launcher = {
  entries: [
    entry('mail', 'Mail', `${ORIGIN}/`, 'm'),
    entry('drive', 'Drive', 'https://drive.example.com/', 'd'),
  ],
  bar: { url: `${ORIGIN}/bar` },
  administers: false,
  opens: [],
};

const done = vi.fn<(name: string) => void>();
const onArchive = vi.fn();
const onAdd = vi.fn();
let fail = false;
/** What an undo waits for before it ends. */
let answered: Promise<void> | undefined;

function Page() {
  const undoable = useUndoable();
  const { pathname } = useLocation();
  usePlatformShortcuts([{ keys: 'E', label: 'Archive', run: onArchive }], { group: 'Mail' });
  const act = (name: string, duration?: number) =>
    undoable.done({
      message: `${name} done`,
      ...(duration !== undefined && { duration }),
      undo: async () => {
        await answered;
        if (fail) throw new Error('It was emptied.');
        done(name);
      },
    });
  return (
    <>
      <p>{pathname}</p>
      <input aria-label="Name" />
      <button type="button" onClick={() => act('First')}>
        First
      </button>
      <button type="button" onClick={() => act('Second')}>
        Second
      </button>
      <button type="button" onClick={() => act('Held', 30_000)}>
        Held
      </button>
      <button type="button" onClick={() => undoable.done({ message: 'Gone for good' })}>
        Plain
      </button>
      <button
        type="button"
        onClick={() => {
          for (let index = 0; index <= UNDO_DEPTH; index++) act(`Number ${index}`);
        }}
      >
        Many
      </button>
      <AppBar add={{ label: 'New email', onAct: onAdd }} />
    </>
  );
}

let notify: ((notice: NotificationNotice) => void) | undefined;

function stubStream(): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      notify = (notice) =>
        controller.enqueue(
          new TextEncoder().encode(`event: notification\ndata: ${JSON.stringify(notice)}\n\n`),
        );
    },
  });
  return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
}

async function renderPage({
  preferences = DEFAULT_PREFERENCES,
  live = false,
  offlineText,
}: {
  preferences?: typeof DEFAULT_PREFERENCES;
  live?: boolean;
  offlineText?: string;
} = {}) {
  stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(session(preferences)),
    [`GET ${relayed(CORE_API_PATHS.launcher)}`]: () => Response.json(launcher),
    [`GET ${relayed(CORE_CHANGE_PATHS.stream)}`]: stubStream,
  });
  const router = createMemoryRouter([{ path: '*', element: <Page /> }]);
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <PlatformProvider live={live} {...(offlineText && { offlineText })}>
        <RouterProvider router={router} />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  // The launcher answered: the bar names this app.
  await screen.findByRole('button', { name: /Mail/ });
  return queryClient;
}

const press = (key: string, options: KeyboardEventInit = {}, target: Element = document.body) =>
  act(async () => {
    fireEvent.keyDown(target, { key, ...options });
  });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const undoButton = () => screen.queryByRole('button', { name: 'Undo' });

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  localStorage.clear();
  fail = false;
  answered = undefined;
});

describe('undo', () => {
  it('undoes the last first, each once, also after the toast has gone', async () => {
    await renderPage();
    click('First');
    click('Second');
    expect(screen.getByText('Second done')).toBeDefined();
    await act(() => vi.advanceTimersByTimeAsync(8000));
    expect(screen.queryByText('Second done')).toBeNull();

    await press('z', { ctrlKey: true });
    await press('z', { ctrlKey: true });
    await press('z', { ctrlKey: true });

    expect(done.mock.calls).toEqual([['Second'], ['First']]);
  });

  it('runs once from its toast, and Ctrl Z then takes the one before', async () => {
    await renderPage();
    click('First');
    click('Second');

    await act(async () => click('Undo'));
    await press('z', { ctrlKey: true });

    expect(done.mock.calls).toEqual([['Second'], ['First']]);
    expect(undoButton()).toBeNull();
  });

  it('says its Undo is under way, and stays until the server answered', async () => {
    await renderPage();
    click('First');
    let answer = () => {};
    answered = new Promise((resolve) => {
      answer = resolve;
    });

    await act(async () => click('Undo'));
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(undoButton()?.getAttribute('aria-busy')).toBe('true');
    await act(async () => answer());

    expect(screen.queryByText('First done')).toBeNull();
    expect(done.mock.calls).toEqual([['First']]);
  });

  it('says why a refused one couldn’t be undone, and drops it', async () => {
    await renderPage();
    click('First');
    fail = true;

    await act(async () => click('Undo'));
    expect(screen.getByText('Couldn’t undo. It was emptied.')).toBeDefined();
    fail = false;
    await press('z', { ctrlKey: true });

    expect(done).not.toHaveBeenCalled();
  });

  it('keeps a longer toast as long as asked', async () => {
    await renderPage();
    click('Held');

    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(screen.getByText('Held done')).toBeDefined();
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.queryByText('Held done')).toBeNull();
  });

  it('keeps twenty, and offers no Undo on what can’t be undone', async () => {
    await renderPage();
    click('Plain');
    expect(screen.getByText('Gone for good')).toBeDefined();
    expect(undoButton()).toBeNull();
    click('Many');

    for (let index = 0; index <= UNDO_DEPTH; index++) await press('z', { metaKey: true });

    expect(done).toHaveBeenCalledTimes(UNDO_DEPTH);
    expect(done.mock.calls.at(-1)).toEqual(['Number 1']);
  });
});

describe('shortcuts', () => {
  it('runs what the page registers, never while typing or in a dialog', async () => {
    await renderPage();

    await press('e');
    expect(onArchive).toHaveBeenCalledTimes(1);
    await press('E', { shiftKey: true });
    await press('e', { ctrlKey: true });
    await press('e', {}, screen.getByRole('textbox', { name: 'Name' }));
    const dialog = document.body.appendChild(document.createElement('dialog'));
    dialog.open = true;
    await press('e');
    dialog.remove();

    expect(onArchive).toHaveBeenCalledTimes(1);
  });

  it('adds with C, and goes to an app with G and its letter', async () => {
    await renderPage();

    await press('c');
    expect(onAdd).toHaveBeenCalledTimes(1);

    await press('g');
    await press('d');
    expect(navigateToUrl).toHaveBeenCalledWith('https://drive.example.com/');
    await press('g');
    await act(() => vi.advanceTimersByTimeAsync(1300));
    await press('d');
    expect(navigateToUrl).toHaveBeenCalledTimes(1);
  });

  it('lists every group with ?', async () => {
    await renderPage();

    await press('?', { shiftKey: true });

    const sheet = await screen.findByRole('dialog', { name: 'Shortcuts' });
    const words = [...sheet.querySelectorAll('dl > div')].map((row) => row.textContent);
    expect(words).toEqual([
      'Search/',
      'Ask ArtemisCtrl J',
      'Go to DriveG D',
      'Undo the last actionCtrl Z',
      'Show this list?',
      'AddC',
      'ArchiveE',
    ]);
  });
});

describe('the page’s state', () => {
  it('applies the account’s display preferences and keeps them', async () => {
    await renderPage({
      preferences: { ...DEFAULT_PREFERENCES, compactRows: true, reducedMotion: true },
    });

    await waitFor(() => expect(document.documentElement.dataset.rows).toBe('compact'));
    expect(document.documentElement.dataset.motion).toBe('reduced');
    expect(JSON.parse(localStorage.getItem('ismou-display') ?? '{}')).toEqual({
      rows: 'compact',
      motion: 'reduced',
    });
  });

  it('says it is offline, then back, and reads everything again', async () => {
    const queryClient = await renderPage({ offlineText: 'Notes are kept here.' });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText('You’re offline')).toBeDefined();
    expect(screen.getByText('Notes are kept here.')).toBeDefined();
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(screen.getByText('Back online')).toBeDefined();
    expect(invalidate).toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(BACK_ONLINE_MS));
    expect(screen.queryByText('Back online')).toBeNull();
  });

  it('shows the notifications the account’s level lets through', async () => {
    await renderPage({ live: true });
    await waitFor(() => expect(notify).toBeDefined());
    const notice = (title: string, level: 'important' | 'normal'): NotificationNotice => ({
      id: title,
      appId: 'mail',
      appName: 'Mail',
      iconUrl: `${ORIGIN}/icon.svg`,
      level,
      title,
      body: 'From Grace',
      url: `${ORIGIN}/inbox/1`,
      createdAt: '2026-12-27T10:00:00.000Z',
    });

    await act(async () => notify?.(notice('Newsletter', 'normal')));
    await act(async () => notify?.(notice('Flight moved', 'important')));

    expect(await screen.findByRole('link', { name: /Flight moved/ })).toHaveProperty(
      'href',
      `${ORIGIN}/inbox/1`,
    );
    expect(screen.queryByText('Newsletter')).toBeNull();
  });

  it('has the other apps fetched ahead where the browser can', async () => {
    HTMLScriptElement.supports = (type) => type === 'speculationrules';
    await renderPage();

    await waitFor(() =>
      expect(document.querySelector('script[type="speculationrules"]')).not.toBeNull(),
    );
    const script = document.querySelector('script[type="speculationrules"]');
    expect(JSON.parse(script?.textContent ?? '')).toEqual({
      prefetch: [{ source: 'list', urls: ['https://drive.example.com/'], eagerness: 'moderate' }],
    });
    Reflect.deleteProperty(HTMLScriptElement, 'supports');
  });
});
