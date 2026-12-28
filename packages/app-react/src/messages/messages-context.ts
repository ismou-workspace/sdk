import type { NotificationNotice } from '@ismou-workspace/contracts';
import { createContext, useContext } from 'react';
import type { Undoable } from '../undo/use-undoable.ts';

/** What just happened, above the bar. */
export interface ShownToast {
  id: string;
  text: string;
  onUndo?: () => void;
  onRetry?: () => void;
  busy?: boolean;
  duration?: number;
}

export interface Messages {
  toast: ShownToast | undefined;
  /** The toast's clock ran out. */
  dismissToast: (id: string) => void;
  notice: NotificationNotice | undefined;
  /** `away` without a connection, `back` for a moment once it returns. */
  connection: 'away' | 'back' | undefined;
  /** What the app says it does of changes made offline. */
  offlineText: string | undefined;
  done: (undoable: Undoable) => void;
  undoLast: () => Promise<void>;
  forget: () => void;
  /** A bar's zone shows the messages, and knows the app's router: until what it returns. */
  claim: (navigate?: (path: string) => void) => () => void;
  /** To a path of this app, by its router when a bar gave it. */
  navigate: (path: string) => void;
}

export const MessagesContext = createContext<Messages | null>(null);

export function useMessagesContext(): Messages {
  const messages = useContext(MessagesContext);
  if (!messages) throw new Error('This needs `PlatformProvider` or `HostSessionProvider`.');
  return messages;
}
