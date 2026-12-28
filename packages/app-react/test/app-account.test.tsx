import './support.ts';
import { relayed } from '@ismou-workspace/app-client';
import {
  APP_PROTOCOL_PATHS,
  type AppSessionState,
  CORE_API_PATHS,
  DEFAULT_PREFERENCES,
  type Launcher,
} from '@ismou-workspace/contracts';
import { createQueryClient, navigateToUrl } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppAccount } from '../src/app-account.tsx';
import { PlatformProvider } from '../src/platform-provider.tsx';

vi.mock('@ismou-workspace/web-kit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ismou-workspace/web-kit')>()),
  navigateToUrl: vi.fn(),
}));

const SESSION: AppSessionState = {
  status: 'authenticated',
  appId: 'mail',
  account: {
    id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatar: { kind: 'generated', seed: '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f' },
  },
  permissions: ['account:read'],
  preferences: DEFAULT_PREFERENCES,
  administrator: false,
  coreUrl: 'http://core.test/',
};

const launcher = (administers: boolean, hasSettings: boolean): Launcher => ({
  entries: [
    {
      id: 'mail',
      kind: 'app',
      name: 'Mail',
      url: `${window.location.origin}/`,
      iconUrl: `${window.location.origin}${APP_PROTOCOL_PATHS.icon}`,
      tint: 'blue',
      hasSettings,
    },
  ],
  bar: { url: 'http://core.test/bar' },
  administers,
  opens: [],
});

async function openMenu({
  administers = false,
  hasSettings = false,
}: {
  administers?: boolean;
  hasSettings?: boolean;
} = {}) {
  stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(SESSION),
    [`GET ${relayed(CORE_API_PATHS.launcher)}`]: () =>
      Response.json(launcher(administers, hasSettings)),
    [`GET ${relayed(CORE_API_PATHS.usageSummary)}`]: () =>
      Response.json({ usedBytes: 12_000_000_000, totalBytes: 100_000_000_000 }),
  });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <PlatformProvider live={false}>
        <AppAccount />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  const trigger = await screen.findByRole('button', { name: 'Account of Ada Lovelace' });
  await vi.waitFor(() => expect(vi.mocked(fetch).mock.calls.length).toBeGreaterThan(1));
  fireEvent.keyDown(trigger, { key: 'Enter' });
  await screen.findByRole('menuitem', { name: 'All settings' });
}

const items = () => screen.getAllByRole('menuitem').map((item) => item.textContent);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('AppAccount', () => {
  it('shows who is signed in, the storage, and leads to the core', async () => {
    await openMenu();

    expect(screen.getByText('ada@example.com')).toBeDefined();
    expect(await screen.findByText('12 GB of 100 GB used on your server')).toBeDefined();
    expect(items()).toEqual(['All settings', 'Sources', 'Keyboard shortcuts', 'Sign out']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sources' }));
    expect(navigateToUrl).toHaveBeenCalledWith('http://core.test/settings/sources');
  });

  it('adds the app’s settings, the administration and the shortcuts where they apply', async () => {
    await openMenu({ administers: true, hasSettings: true });

    expect(items()).toEqual([
      'Mail settings',
      'All settings',
      'Sources',
      'Admin',
      'Keyboard shortcuts',
      'Sign out',
    ]);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mail settings' }));
    expect(navigateToUrl).toHaveBeenCalledWith('http://core.test/settings/apps/mail?from=mail');
  });

  it('opens the sheet of shortcuts', async () => {
    await openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Keyboard shortcuts' }));

    expect(await screen.findByText('Undo the last action')).toBeDefined();
  });
});
