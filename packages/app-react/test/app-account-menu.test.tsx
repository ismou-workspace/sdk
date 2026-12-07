import { APP_PROTOCOL_PATHS, type AppSessionState } from '@ismou-workspace/contracts';
import { EntityAvatar } from '@ismou-workspace/ui';
import { createQueryClient } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppAccountMenu } from '../src/app-account-menu.tsx';
import { PlatformProvider } from '../src/platform-provider.tsx';

const SEED = '7b6e2d1c-3f4a-4b5c-8d9e-0a1b2c3d4e5f';
const FILE_ID = '3d2c1b0a-9f8e-4d7c-a6b5-4c3d2e1f0a9b';
const PICTURE_URL = `http://core.test/files/${FILE_ID}`;

const SESSION = {
  status: 'authenticated',
  appId: 'contacts',
  account: {
    id: '1f0c6a52-8a39-4c43-9d55-0f6c1b0e2a11',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
    avatar: { kind: 'generated', seed: SEED },
  },
  permissions: ['account:read'],
  preferences: { locale: 'en' },
  administrator: false,
  coreUrl: 'http://core.test/',
} satisfies AppSessionState;

function renderMenu(session: AppSessionState) {
  stubFetch({ [`GET ${APP_PROTOCOL_PATHS.session}`]: () => Response.json(session) });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <PlatformProvider>
        <AppAccountMenu />
      </PlatformProvider>
    </QueryClientProvider>,
  );
  return screen.findByRole('button', { description: 'Account menu' });
}

/** The avatar's markup without its generated element ids, which differ between renders. */
function avatarDrawing(container: Element): string | undefined {
  return container
    .querySelector('[data-slot="entity-avatar"]')
    ?.innerHTML.replace(/(id="|url\(#|href="#)[^")]*/g, '$1');
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AppAccountMenu', () => {
  it('shows the signed-in account, account management on the core and sign-out', async () => {
    const trigger = await renderMenu(SESSION);
    // A generated avatar is drawn from its seed, so renaming the account keeps the same face.
    const seeded = render(<EntityAvatar name={SEED} size={32} />);
    expect(avatarDrawing(trigger)).toBe(avatarDrawing(seeded.container));
    seeded.unmount();
    fireEvent.keyDown(trigger, { key: 'Enter' });

    expect(await screen.findByText('Ada Lovelace')).toBeDefined();
    expect(screen.getByText('ada@example.com')).toBeDefined();
    expect(screen.getByRole('menuitem', { name: 'Manage account' }).getAttribute('href')).toBe(
      'http://core.test/account',
    );
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeDefined();
  });

  it("shows the account's uploaded picture", async () => {
    const trigger = await renderMenu({
      ...SESSION,
      account: { ...SESSION.account, avatar: { kind: 'file', fileId: FILE_ID, url: PICTURE_URL } },
    });
    expect(trigger.querySelector('img')?.getAttribute('src')).toBe(PICTURE_URL);
  });
});
