import { APP_PROTOCOL_PATHS } from '@ismou-workspace/contracts';
import { createQueryClient, navigateToUrl } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSignOut } from '../src/use-sign-out.ts';

vi.mock('@ismou-workspace/web-kit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ismou-workspace/web-kit')>()),
  navigateToUrl: vi.fn(),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.mocked(navigateToUrl).mockClear();
});

describe('useSignOut', () => {
  it('ends the session, then follows the redirect the app server chose', async () => {
    stubFetch({
      [`POST ${APP_PROTOCOL_PATHS.signOut}`]: () =>
        Response.json({ redirectTo: 'http://core.test/logout' }),
    });
    const { result } = renderHook(() => useSignOut(), { wrapper });

    result.current.mutate();

    await waitFor(() => expect(navigateToUrl).toHaveBeenCalledWith('http://core.test/logout'), {
      timeout: 5000,
    });
    // The whole test, not just the wait: under the suite's load the default 5 s is too short.
  }, 20_000);

  it('stays on the page when signing out fails', async () => {
    stubFetch({
      [`POST ${APP_PROTOCOL_PATHS.signOut}`]: () =>
        Response.json({ error: { message: 'Down.' } }, { status: 500 }),
    });
    const { result } = renderHook(() => useSignOut(), { wrapper });

    result.current.mutate();

    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 5000 });
    expect(navigateToUrl).not.toHaveBeenCalled();
  }, 20_000);
});
