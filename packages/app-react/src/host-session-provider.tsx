import { AppSessionContext, type AuthenticatedAppSessionState } from '@ismou-workspace/app-client';
import type { ReactNode } from 'react';
import { PlatformServices } from './platform-services.tsx';

export interface HostSessionProviderProps {
  /** The signed-in account, as the page already knows it. */
  session: AuthenticatedAppSessionState;
  children: ReactNode;
  /** Whether the page's queries follow the changes the core streams (on by default). */
  live?: boolean;
}

/**
 * The platform's components in a page that holds its session itself: the core's own web client,
 * which draws its bar itself (with `PlatformMessages` above it).
 * An app uses `PlatformProvider`, which reads the session from its server. Must be rendered
 * inside a `QueryClientProvider` and a `LocaleProvider`, with `coreTransport` set.
 */
export function HostSessionProvider({ session, children, live = true }: HostSessionProviderProps) {
  return (
    <AppSessionContext.Provider value={session}>
      <PlatformServices live={live}>{children}</PlatformServices>
    </AppSessionContext.Provider>
  );
}
