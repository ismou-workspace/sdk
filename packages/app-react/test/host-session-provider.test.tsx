import { type AuthenticatedAppSessionState, useAppSession } from '@ismou-workspace/app-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useAssistantRegistry } from '../src/assistant/use-assistant.ts';
import { HostSessionProvider } from '../src/host-session-provider.tsx';

afterEach(cleanup);

const session = {
  status: 'authenticated',
  coreUrl: 'http://core.test',
  account: { name: 'Ada' },
} as AuthenticatedAppSessionState;

function Shown() {
  const { account } = useAppSession();
  return <p>{useAssistantRegistry() ? account.name : 'no registry'}</p>;
}

describe('HostSessionProvider', () => {
  it('gives the platform’s components the session the page holds', () => {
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
