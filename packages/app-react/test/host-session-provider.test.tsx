import { type AuthenticatedAppSessionState, useAppSession } from '@ismou-workspace/app-client';
import { DEFAULT_PREFERENCES } from '@ismou-workspace/contracts';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { useContext } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageRegistryContext } from '../src/bar/use-page.ts';
import { HostSessionProvider } from '../src/host-session-provider.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const session = {
  status: 'authenticated',
  coreUrl: 'http://core.test',
  account: { name: 'Ada' },
  preferences: DEFAULT_PREFERENCES,
} as AuthenticatedAppSessionState;

function Shown() {
  const { account } = useAppSession();
  return <p>{useContext(PageRegistryContext) ? 'registry' : account.name}</p>;
}

describe('HostSessionProvider', () => {
  it('gives the platform’s components the session the page holds', () => {
    stubFetch({ 'GET /api/core/launcher': () => new Response(null, { status: 502 }) });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <HostSessionProvider session={session} live={false}>
          <Shown />
        </HostSessionProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText('Ada')).toBeDefined();
  });
});
