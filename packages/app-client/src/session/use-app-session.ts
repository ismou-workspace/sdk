import type { AppSessionState, DelegablePermission } from '@ismou-workspace/contracts';
import { createContext, useContext } from 'react';

/** The `AppSessionState` of a signed-in account: the only one the app renders with. */
export type AuthenticatedAppSessionState = Extract<AppSessionState, { status: 'authenticated' }>;

export const AppSessionContext = createContext<AuthenticatedAppSessionState | null>(null);

/** The signed-in account, its permissions in this app and the core URL. */
export function useAppSession(): AuthenticatedAppSessionState {
  const session = useContext(AppSessionContext);
  if (!session)
    throw new Error(
      'useAppSession must be used under the platform provider (PlatformProvider on the web).',
    );
  return session;
}

export function useHasPermission(permission: DelegablePermission): boolean {
  return useAppSession().permissions.includes(permission);
}
