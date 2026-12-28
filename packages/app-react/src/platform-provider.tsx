import {
  APP_SESSION_QUERY_KEY,
  AppSessionContext,
  fetchAppSessionState,
} from '@ismou-workspace/app-client';
import { detectLocale } from '@ismou-workspace/translations';
import { LocaleProvider, useSharedMessages } from '@ismou-workspace/translations/react';
import { PageState } from '@ismou-workspace/ui';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { BarProvider } from './bar/bar-provider.tsx';
import { PageRegistryContext, useNewPageRegistry } from './bar/use-page.ts';
import { PlatformServices } from './platform-services.tsx';
import { applyStoredDisplay } from './preferences/apply-preferences.ts';
import { sessionRedirectUrl } from './session-redirect.ts';
import { UnenrolledPage } from './unenrolled-page.tsx';

/**
 * While unenrolled, or the server not answering, the page asks this often: whether an
 * administrator enrolled the app, whether it is back.
 */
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
      query.state.status === 'error' || query.state.data?.status === 'unenrolled'
        ? ENROLLMENT_POLL_MS
        : false,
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
  /** Said under "You're offline" by an app that keeps changes made meanwhile. */
  offlineText?: string;
}

/**
 * Makes a web client an app of the platform: shows its manifest until an administrator enrolls
 * it, sends the browser to sign in when needed, and renders `children` only for a signed-in account, in the account's language
 * (the browser's until it is known). Keeps the page's queries fresh while signed in (`live`).
 * Holds what the page tells the bar (`usePageContext`, `usePageAction`...) and the core's bar
 * page, which `AppBar` opens. Must be rendered inside a `QueryClientProvider`.
 */
export function PlatformProvider({
  children,
  signIn,
  live = true,
  offlineText,
}: PlatformProviderProps) {
  useState(applyStoredDisplay);
  const session = useAppSessionState();
  const registry = useNewPageRegistry();
  const locale =
    session.data?.status === 'authenticated'
      ? session.data.preferences.locale
      : detectLocale(navigator.languages);
  return (
    <LocaleProvider locale={locale}>
      <PageRegistryContext.Provider value={registry}>
        <PlatformGate signIn={signIn} live={live} offlineText={offlineText}>
          {children}
        </PlatformGate>
      </PageRegistryContext.Provider>
    </LocaleProvider>
  );
}

function PlatformGate({
  children,
  signIn = { kind: 'redirect' },
  live = true,
  offlineText,
}: PlatformProviderProps & { offlineText?: string | undefined }) {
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

  // The app's name, as its page is titled: nothing else says it before the session.
  const app = document.title;
  const loading = (text: string) => (
    <PageState state="loading" title={t.platform.state.loading.title} text={text} />
  );

  if (session.isError && !session.data) {
    const words = t.platform.state.notResponding;
    return (
      <PageState
        state="broken"
        title={words.title(app)}
        text={words.text}
        action={{ label: t.common.retry, onAct: () => void refetch() }}
      />
    );
  }

  switch (session.data?.status) {
    case undefined:
      return loading(t.platform.state.loading.text(app));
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
          <PageState
            state="sessionOver"
            title={t.platform.connectTitle}
            text={t.platform.connectDescription}
            action={{ label: t.platform.connect, onAct: connect }}
          />
        );
      }
      return loading(t.platform.redirectingToSignIn);
    case 'authenticated':
      return (
        <AppSessionContext.Provider value={session.data}>
          <PlatformServices live={live} offlineText={offlineText}>
            <BarProvider>{children}</BarProvider>
          </PlatformServices>
        </AppSessionContext.Provider>
      );
  }
}
