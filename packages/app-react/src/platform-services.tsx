import { useAppSession } from '@ismou-workspace/app-client';
import type { NotificationNotice } from '@ismou-workspace/contracts';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { LiveUpdates } from './live-updates.tsx';
import { type Messages, MessagesContext } from './messages/messages-context.ts';
import { MessageStack } from './messages/platform-messages.tsx';
import { useConnection } from './offline/use-connection.ts';
import { useDisplayPreferences } from './preferences/apply-preferences.ts';
import { ShortcutsProvider } from './shortcuts/shortcuts-provider.tsx';
import { useSpeculationRules } from './speculation.ts';
import { useUndoToast } from './undo/use-undo-toast.ts';

/** How long a notification stays on screen. */
export const NOTICE_SHOWN_MS = 8000;

export interface PlatformServicesProps {
  children: ReactNode;
  live: boolean;
  offlineText?: string | undefined;
}

/**
 * What a signed-in page has whatever it shows: live updates, toasts and Undo, the keyboard, the
 * account's display preferences, the connection, notifications.
 */
export function PlatformServices({ children, live, offlineText }: PlatformServicesProps) {
  const { preferences } = useAppSession();
  useDisplayPreferences(preferences);
  useSpeculationRules();
  const { connection, onLiveStatus } = useConnection();
  const { toast, done, undoLast, forget, dismissToast } = useUndoToast();

  const [notice, setNotice] = useState<NotificationNotice>();
  const level = useRef(preferences.notifications);
  level.current = preferences.notifications;
  const onNotification = useCallback((received: NotificationNotice) => {
    if (level.current === 'all' || level.current === received.level) setNotice(received);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), NOTICE_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // The bars showing the messages, and the router the latest gave.
  const [claims, setClaims] = useState(0);
  const router = useRef<(path: string) => void>(undefined);
  const claim = useCallback((navigate?: (path: string) => void) => {
    if (navigate) router.current = navigate;
    setClaims((count) => count + 1);
    return () => {
      if (router.current === navigate) router.current = undefined;
      setClaims((count) => count - 1);
    };
  }, []);
  const navigate = useCallback((path: string) => {
    if (router.current) router.current(path);
    else navigateToUrl(new URL(path, window.location.origin).href);
  }, []);

  const messages: Messages = {
    toast,
    dismissToast,
    notice,
    connection,
    offlineText,
    done,
    undoLast,
    forget,
    claim,
    navigate,
  };

  return (
    <MessagesContext.Provider value={messages}>
      <ShortcutsProvider>
        {live && <LiveUpdates onNotification={onNotification} onStatus={onLiveStatus} />}
        {children}
        {/* A page without a bar still hears them. */}
        {claims === 0 && (
          <div className="-translate-x-1/2 fixed bottom-24 left-1/2 z-bar grid w-[min(680px,calc(100%-32px))] gap-2">
            <MessageStack />
          </div>
        )}
      </ShortcutsProvider>
    </MessagesContext.Provider>
  );
}
