import { useMessagesContext } from '../messages/messages-context.ts';

/** Something done at once, and how to take it back. */
export interface Undoable {
  /** What just happened. */
  message: string;
  /** The real inverse call. Left out: it can't be undone. */
  undo?: () => Promise<unknown>;
  /** What failed, done again: the toast offers "Try again". Never with `undo`. */
  retry?: () => unknown;
  /** Milliseconds the toast stays, over the 8 s with Undo and 4 s without. */
  duration?: number;
}

/**
 * Toasts with Undo, and `Ctrl Z`: one stack for the window, 20 deep, each undone once, also after
 * its toast has gone.
 */
export function useUndoable(): {
  /** Shows the toast. */
  done: (undoable: Undoable) => void;
  undoLast: () => Promise<void>;
  /** Forgets everything that could be undone, as an app locking what it holds must. */
  forget: () => void;
} {
  const { done, undoLast, forget } = useMessagesContext();
  return { done, undoLast, forget };
}
