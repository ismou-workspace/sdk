import { DEFAULT_PREFERENCES, type Entity, type ProviderSummary } from '@ismou-workspace/contracts';
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type * as React from 'react';
import { createQueryClient } from '../../src/http/query-client.ts';
import { APP_SESSION_QUERY_KEY } from '../../src/session/app-session.api.ts';
import type { AuthenticatedAppSessionState } from '../../src/session/use-app-session.ts';
import { AppSessionContext } from '../../src/session/use-app-session.ts';

export const session: AuthenticatedAppSessionState = {
  status: 'authenticated',
  appId: 'drive',
  account: {
    id: '4f0c1c8e-6a3b-4a55-9d9b-2f4d0f3a1b11',
    name: 'Ada',
    email: 'ada@example.test',
    avatar: { kind: 'generated', seed: '0b7a7f3e-2f6d-4c5a-9b1e-8d3c2a1f4e55' },
  },
  permissions: ['directory:read'],
  preferences: DEFAULT_PREFERENCES,
  administrator: false,
  coreUrl: 'http://core.test',
};

/** The providers a client renders under: queries, and a signed-in session in their cache. */
export function withSession(queryClient: QueryClient = createQueryClient()) {
  queryClient.setQueryData(APP_SESSION_QUERY_KEY, session);
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AppSessionContext value={session}>{children}</AppSessionContext>
      </QueryClientProvider>
    );
  };
}

export function provider(overrides: Partial<ProviderSummary> = {}): ProviderSummary {
  return {
    id: 'drive',
    name: 'Drive',
    url: 'http://drive.test',
    iconUrl: 'http://drive.test/icon.svg',
    operations: ['list', 'read'],
    available: true,
    consented: true,
    external: false,
    active: true,
    writable: true,
    ...overrides,
  };
}

export function entity(id: string, overrides: Partial<Entity> = {}): Entity {
  return {
    type: 'drive.item',
    providerId: 'drive',
    ownerId: 'ada',
    id,
    parent: null,
    url: null,
    createdAt: null,
    updatedAt: null,
    data: { name: id },
    place: null,
    access: { permissions: ['read'], via: null },
    ...overrides,
  };
}
