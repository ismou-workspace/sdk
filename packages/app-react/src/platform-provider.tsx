import { detectLocale } from '@ismou-workspace/translations';
import { LocaleProvider, useSharedMessages } from '@ismou-workspace/translations/react';
import { FullPageMessage, RetryMessage } from '@ismou-workspace/ui';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { fetchAppSessionState } from './app-session.api.ts';
import { AssistantRegistryContext, useNewAssistantRegistry } from './assistant/use-assistant.ts';
import { sessionRedirectUrl } from './session-redirect.ts';
import { UnenrolledPage } from './unenrolled-page.tsx';
import { AppSessionContext } from './use-app-session.ts';

const APP_SESSION_QUERY_KEY = ['app-session'] as const;

/** While unenrolled, the page asks this often whether an administrator enrolled the app. */
const ENROLLMENT_POLL_MS = 5000;

function useAppSessionState() {
  return useQuery({
    queryKey: APP_SESSION_QUERY_KEY,
    queryFn: ({ signal }) => fetchAppSessionState(signal),
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: (query) =>
      query.state.data?.status === 'unenrolled' ? ENROLLMENT_POLL_MS : false,
  });
}

export interface PlatformProviderProps {
  children: ReactNode;
}

/**
 * Makes a web client an app of the platform: shows its manifest until an administrator enrolls
 * it, sends the browser to sign in when needed, and renders `children` only for a signed-in account, in the account's language
 * (the browser's until it is known). Holds what the page tells the platform's assistant
 * (`useAssistantContext`, `useAssistantAction`). Must be rendered inside a `QueryClientProvider`.
 */
export function PlatformProvider({ children }: PlatformProviderProps) {
  const session = useAppSessionState();
  const assistant = useNewAssistantRegistry();
  const locale =
    session.data?.status === 'authenticated'
      ? session.data.preferences.locale
      : detectLocale(navigator.languages);
  return (
    <LocaleProvider locale={locale}>
      <AssistantRegistryContext.Provider value={assistant}>
        <PlatformGate>{children}</PlatformGate>
      </AssistantRegistryContext.Provider>
    </LocaleProvider>
  );
}

function PlatformGate({ children }: PlatformProviderProps) {
  const session = useAppSessionState();
  const t = useSharedMessages();
  const redirectUrl = session.data ? sessionRedirectUrl(session.data, window.location) : null;

  useEffect(() => {
    if (redirectUrl) navigateToUrl(redirectUrl);
  }, [redirectUrl]);

  if (session.isError) {
    return (
      <RetryMessage
        serviceName={t.platform.application}
        error={session.error}
        onRetry={() => session.refetch()}
      />
    );
  }

  switch (session.data?.status) {
    case undefined:
      return <FullPageMessage loading title={t.common.loading} />;
    case 'unenrolled':
      return <UnenrolledPage session={session.data} />;
    case 'unauthenticated':
      return <FullPageMessage loading title={t.platform.redirectingToSignIn} />;
    case 'authenticated':
      return (
        <AppSessionContext.Provider value={session.data}>{children}</AppSessionContext.Provider>
      );
  }
}
