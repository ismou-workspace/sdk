import {
  APP_SESSION_QUERY_KEY,
  AppSessionContext,
  fetchAppSessionState,
  startLiveUpdates,
} from '@ismou-workspace/app-client';
import { detectLocale } from '@ismou-workspace/translations';
import { LocaleProvider, useSharedMessages } from '@ismou-workspace/translations/react';
import { Button, FullPageMessage, RetryMessage } from '@ismou-workspace/ui';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { AssistantRegistryContext, useNewAssistantRegistry } from './assistant/use-assistant.ts';
import { documentVisibility } from './document-visibility.ts';
import { sessionRedirectUrl } from './session-redirect.ts';
import { UnenrolledPage } from './unenrolled-page.tsx';

/** While unenrolled, the page asks this often whether an administrator enrolled the app. */
const ENROLLMENT_POLL_MS = 5000;

function useAppSessionState() {
  return useQuery({
    queryKey: APP_SESSION_QUERY_KEY,
    queryFn: ({ signal }) => fetchAppSessionState(signal),
    staleTime: Number.POSITIVE_INFINITY,
    // Back on the page, the account as it is now: its language may have changed in the core
    // (the core tells the app, whose session renews its grant).
    refetchOnWindowFocus: 'always',
    refetchInterval: (query) =>
      query.state.data?.status === 'unenrolled' ? ENROLLMENT_POLL_MS : false,
  });
}

/** The window sign-in opens in, for a page signing in by popup: one at a time. */
export const SIGN_IN_POPUP_NAME = 'ismou-sign-in';

/** Its size: the core's sign-in page fits. */
const SIGN_IN_POPUP_FEATURES = 'popup,width=480,height=720';

/** While its sign-in popup may be open, the page reads the session this often… */
export const SIGN_IN_POLL_MS = 1500;

/** …for this long at most. */
const SIGN_IN_POLL_LIMIT_MS = 10 * 60_000;

/**
 * How a signed-out person signs in. By default the browser goes to sign in, and comes back. A
 * page framed by another app can't: the core's sign-in and consent pages refuse to be framed.
 * It signs in by popup: a "Connect" button opens sign-in in a popup, which comes back to
 * `returnPath` (a page of the app closing itself); the session is read again each time the
 * window regains focus, and every little while once the popup opened (a frame may never get
 * the focus back). `signedOut` draws what a signed-out person sees instead of the full page
 * (a framed page shown as one line), from `connect`, which opens the popup.
 */
export type SignInMode =
  | { kind: 'redirect' }
  | { kind: 'popup'; returnPath: string; signedOut?: (connect: () => void) => ReactNode };

export interface PlatformProviderProps {
  children: ReactNode;
  /** How a signed-out person signs in: the browser goes there by default. */
  signIn?: SignInMode;
  /**
   * Whether the page keeps its queries fresh as what they show changes, on another device, in
   * another app or on a server (live updates: on by default). A page showing nothing that
   * changes (a picture viewer) may turn it off.
   */
  live?: boolean;
}

/** While mounted, the page's queries follow the changes the core streams. */
function LiveUpdates() {
  const queryClient = useQueryClient();
  useEffect(
    () => startLiveUpdates({ queryClient, visibility: documentVisibility(document) }),
    [queryClient],
  );
  return null;
}

/**
 * Makes a web client an app of the platform: shows its manifest until an administrator enrolls
 * it, sends the browser to sign in when needed, and renders `children` only for a signed-in account, in the account's language
 * (the browser's until it is known). Keeps the page's queries fresh while signed in (`live`).
 * Holds what the page tells the platform's assistant (`useAssistantContext`,
 * `useAssistantAction`). Must be rendered inside a `QueryClientProvider`.
 */
export function PlatformProvider({ children, signIn, live = true }: PlatformProviderProps) {
  const session = useAppSessionState();
  const assistant = useNewAssistantRegistry();
  const locale =
    session.data?.status === 'authenticated'
      ? session.data.preferences.locale
      : detectLocale(navigator.languages);
  return (
    <LocaleProvider locale={locale}>
      <AssistantRegistryContext.Provider value={assistant}>
        <PlatformGate signIn={signIn} live={live}>
          {children}
        </PlatformGate>
      </AssistantRegistryContext.Provider>
    </LocaleProvider>
  );
}

function PlatformGate({ children, signIn = { kind: 'redirect' }, live }: PlatformProviderProps) {
  const session = useAppSessionState();
  const t = useSharedMessages();
  const popup = signIn.kind === 'popup' ? signIn : undefined;
  const redirectUrl = session.data
    ? sessionRedirectUrl(session.data, window.location, popup?.returnPath)
    : null;
  const signedOut = session.data?.status === 'unauthenticated';
  const { refetch } = session;

  useEffect(() => {
    if (redirectUrl && !popup) navigateToUrl(redirectUrl);
  }, [redirectUrl, popup]);

  // Signing in by popup: back from it, the session is read again.
  useEffect(() => {
    if (!popup || !signedOut) return;
    const check = () => void refetch();
    window.addEventListener('focus', check);
    return () => window.removeEventListener('focus', check);
  }, [popup, signedOut, refetch]);

  // While the popup may be open: when it opened, so the session is read until signed in.
  const [popupOpenedAt, setPopupOpenedAt] = useState<number | null>(null);
  useEffect(() => {
    if (popupOpenedAt === null || !signedOut) return;
    const timer = setInterval(() => {
      if (Date.now() - popupOpenedAt > SIGN_IN_POLL_LIMIT_MS) setPopupOpenedAt(null);
      else void refetch();
    }, SIGN_IN_POLL_MS);
    return () => clearInterval(timer);
  }, [popupOpenedAt, signedOut, refetch]);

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
      if (popup && redirectUrl) {
        const connect = () => {
          window.open(redirectUrl, SIGN_IN_POPUP_NAME, SIGN_IN_POPUP_FEATURES);
          setPopupOpenedAt(Date.now());
        };
        if (popup.signedOut) return popup.signedOut(connect);
        return (
          <FullPageMessage
            title={t.platform.connectTitle}
            description={t.platform.connectDescription}
            action={<Button onClick={connect}>{t.platform.connect}</Button>}
          />
        );
      }
      return <FullPageMessage loading title={t.platform.redirectingToSignIn} />;
    case 'authenticated':
      return (
        <AppSessionContext.Provider value={session.data}>
          {live && <LiveUpdates />}
          {children}
        </AppSessionContext.Provider>
      );
  }
}
