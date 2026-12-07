import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  type Launcher,
} from '@ismou-workspace/contracts';
import { AppSwitcher } from '@ismou-workspace/ui';
import { createQueryClient } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLauncherApps } from '../src/app-launcher.tsx';
import { relayed } from '../src/entities/entities.api.ts';
import { PlatformProvider } from '../src/platform-provider.tsx';

const SESSION: AppSessionState = {
  status: 'authenticated',
  appId: 'contacts',
  account: {
    id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
  },
  permissions: ['account:read'],
  preferences: { locale: 'en' },
  administrator: false,
  coreUrl: 'http://core.test/',
};

/** The page under test is served by the contacts app: its entry lives at this origin. */
const LAUNCHER: Launcher = {
  entries: [
    {
      id: 'account',
      kind: 'account',
      name: 'Account',
      url: 'http://core.test/account',
      iconUrl: 'http://core.test/favicon.svg',
    },
    {
      id: 'app-contact',
      kind: 'app',
      name: 'Contacts',
      url: `${window.location.origin}/`,
      iconUrl: `${window.location.origin}${APP_PROTOCOL_PATHS.icon}`,
    },
    {
      id: 'app-notes',
      kind: 'app',
      name: 'Notes',
      url: 'http://notes.test/',
      iconUrl: `http://notes.test${APP_PROTOCOL_PATHS.icon}`,
    },
  ],
  assistant: null,
};

function LauncherSwitcher() {
  const apps = useLauncherApps();
  return apps ? <AppSwitcher apps={apps} /> : null;
}

function renderLauncher(launcher: () => Response) {
  stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(SESSION),
    [`GET ${relayed(CORE_API_PATHS.launcher)}`]: launcher,
  });
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults([], { retry: false });
  return render(
    <QueryClientProvider client={queryClient}>
      <PlatformProvider>
        <p>Signed in</p>
        <LauncherSwitcher />
      </PlatformProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useLauncherApps', () => {
  it('lists what the account can open, this app marked as current', async () => {
    renderLauncher(() => Response.json(LAUNCHER));

    const trigger = await screen.findByRole('button', { name: 'Apps' });
    fireEvent.keyDown(trigger, { key: 'Enter' });

    const menu = await screen.findByRole('menu');
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Account', 'Contacts', 'Notes']);
    expect(items.map((item) => item.getAttribute('href'))).toEqual(
      LAUNCHER.entries.map((entry) => entry.url),
    );
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([null, 'page', null]);
    expect(items[2]?.querySelector('img')?.getAttribute('src')).toBe(
      `http://notes.test${APP_PROTOCOL_PATHS.icon}`,
    );
  });

  it('stays hidden when the core cannot be reached', async () => {
    renderLauncher(() =>
      Response.json({ error: { message: 'The core is unreachable.' } }, { status: 502 }),
    );

    expect(await screen.findByText('Signed in')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Apps' })).toBeNull();
  });
});
