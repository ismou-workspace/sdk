import { useAppSession, useHasPermission } from '@ismou-workspace/app-client';
import {
  APP_PROTOCOL_PATHS,
  type AppManifest,
  type AppSessionState,
  DEFAULT_PREFERENCES,
} from '@ismou-workspace/contracts';
import { createQueryClient, navigateToUrl } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlatformProvider, SIGN_IN_POLL_MS, type SignInMode } from '../src/platform-provider.tsx';

vi.mock('@ismou-workspace/web-kit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ismou-workspace/web-kit')>()),
  navigateToUrl: vi.fn(),
}));

function SessionSummary() {
  const { account } = useAppSession();
  const canWrite = useHasPermission('directory:read');
  return (
    <p>
      {account.name} {canWrite ? 'can write' : 'read only'}
    </p>
  );
}

function renderWithSession(
  session: AppSessionState | (() => AppSessionState),
  signIn?: SignInMode,
) {
  stubFetch({
    [`GET ${APP_PROTOCOL_PATHS.session}`]: () =>
      Response.json(typeof session === 'function' ? session() : session),
  });
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <PlatformProvider signIn={signIn}>
        <SessionSummary />
      </PlatformProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.mocked(navigateToUrl).mockClear();
});

describe('PlatformProvider', () => {
  it('renders its children with the authenticated session', async () => {
    renderWithSession({
      status: 'authenticated',
      appId: 'contacts',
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
    });

    expect(await screen.findByText('Ada Lovelace read only')).toBeDefined();
  });

  it('redirects to sign in and keeps its children hidden', async () => {
    renderWithSession({ status: 'unauthenticated', signInUrl: APP_PROTOCOL_PATHS.signIn });

    expect(await screen.findByText('Redirecting you to sign in')).toBeDefined();
    expect(screen.queryByText(/Ada/)).toBeNull();
    await waitFor(() =>
      expect(navigateToUrl).toHaveBeenCalledWith(
        `${window.location.origin}${APP_PROTOCOL_PATHS.signIn}?return_to=%2F`,
      ),
    );
  });

  it('signs in by popup when framed, and reads the session again on focus', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    let session: AppSessionState = {
      status: 'unauthenticated',
      signInUrl: APP_PROTOCOL_PATHS.signIn,
    };
    renderWithSession(() => session, { kind: 'popup', returnPath: '/embed/signed-in' });

    fireEvent.click(await screen.findByRole('button', { name: 'Connect' }));
    expect(open).toHaveBeenCalledWith(
      `${window.location.origin}${APP_PROTOCOL_PATHS.signIn}?return_to=%2Fembed%2Fsigned-in`,
      'ismou-sign-in',
      expect.any(String),
    );
    // Never sent to sign in inside the frame.
    expect(navigateToUrl).not.toHaveBeenCalled();

    session = {
      status: 'authenticated',
      appId: 'contacts',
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
    fireEvent.focus(window);
    expect(await screen.findByText('Ada Lovelace read only')).toBeDefined();
    open.mockRestore();
  });

  it('draws its own signed-out view, and reads the session until the popup signed in', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    let session: AppSessionState = {
      status: 'unauthenticated',
      signInUrl: APP_PROTOCOL_PATHS.signIn,
    };
    renderWithSession(() => session, {
      kind: 'popup',
      returnPath: '/embed/signed-in',
      signedOut: (connect) => (
        <button type="button" onClick={connect}>
          Sign in to ask
        </button>
      ),
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Sign in to ask' }));
    expect(open).toHaveBeenCalledOnce();

    session = {
      status: 'authenticated',
      appId: 'contacts',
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
    // No focus comes back: the session is read again all the same.
    expect(
      await screen.findByText('Ada Lovelace read only', undefined, {
        timeout: SIGN_IN_POLL_MS * 3,
      }),
    ).toBeDefined();
    open.mockRestore();
  });

  it('links an unenrolled app to its review in the core, its manifest shown too', async () => {
    const manifest: AppManifest = {
      id: 'contacts',
      name: 'Contacts',
      permissions: ['account:read'],
      url: 'http://contacts.test',
      types: [],
      provides: {},
      accountData: [],
      jwks: {
        keys: [{ kty: 'EC', crv: 'P-256', x: 'x', y: 'y', kid: 'key', alg: 'ES256', use: 'sig' }],
      },
    };
    renderWithSession({ status: 'unenrolled', coreUrl: 'http://core.test', manifest });

    document.title = 'Contacts';
    expect(await screen.findByText('Contacts is waiting for approval')).toBeDefined();
    expect(screen.getByText(/"provides": \{/)).toBeDefined();
    expect(navigateToUrl).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Approve app' }));
    expect(navigateToUrl).toHaveBeenCalledWith(
      'http://core.test/settings/admin/apps?enroll=http%3A%2F%2Fcontacts.test',
    );
  });

  it('offers to try again when the app server is unreachable', async () => {
    document.title = 'Ismou';
    stubFetch({
      [`GET ${APP_PROTOCOL_PATHS.session}`]: () =>
        Response.json({ error: { message: 'Service unavailable.' } }, { status: 503 }),
    });
    const queryClient = createQueryClient();
    queryClient.setQueryDefaults([], { retry: false });
    render(
      <QueryClientProvider client={queryClient}>
        <PlatformProvider>
          <SessionSummary />
        </PlatformProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Ismou isn’t responding')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeDefined();
  });
});
