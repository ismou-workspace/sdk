import { useSharedMessages } from '@ismou-workspace/translations/react';
import { useCallback, useRef, useState } from 'react';
import type { ShownToast } from '../messages/messages-context.ts';
import { type UndoEntry, UndoStack } from './undo-stack.ts';
import type { Undoable } from './use-undoable.ts';

/** The one toast on screen and the stack behind it. */
export function useUndoToast() {
  const failed = useSharedMessages().platform.undo.failed;
  const [stack] = useState(() => new UndoStack());
  const [toast, setToast] = useState<ShownToast>();
  const next = useRef(0);

  const show = useCallback((shown: Omit<ShownToast, 'id'>) => {
    const id = String(++next.current);
    setToast({ ...shown, id });
    return id;
  }, []);

  const hide = useCallback(
    (id: string) => setToast((current) => (current?.id === id ? undefined : current)),
    [],
  );

  const run = useCallback(
    async (entry: UndoEntry) => {
      if (entry.run) return;
      entry.run = true;
      // Its toast, if still there, says so and stays until the server answered.
      setToast((current) => (current?.id === entry.toastId ? { ...current, busy: true } : current));
      try {
        await entry.undo();
        hide(entry.toastId);
      } catch (error) {
        const reason = error instanceof Error ? error.message : '';
        show({ text: reason ? `${failed}. ${reason}` : failed });
      }
    },
    [failed, hide, show],
  );

  const done = useCallback(
    ({ message, undo, retry, duration }: Undoable) => {
      const entry: UndoEntry | undefined = undo && { undo, toastId: '', run: false };
      const id = show({
        text: message,
        ...(duration !== undefined && { duration }),
        ...(entry && { onUndo: () => void run(entry) }),
        ...(retry && {
          onRetry: () => {
            hide(id);
            retry();
          },
        }),
      });
      if (entry) {
        entry.toastId = id;
        stack.push(entry);
      }
    },
    [show, run, hide, stack],
  );

  const undoLast = useCallback(async () => {
    const entry = stack.pop();
    if (entry) await run(entry);
  }, [stack, run]);

  const forget = useCallback(() => {
    stack.clear();
    setToast((current) => (current?.onUndo ? undefined : current));
  }, [stack]);

  return { toast, done, undoLast, forget, dismissToast: hide };
}
