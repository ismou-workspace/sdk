import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';
import { PortalContext } from '../lib/portal.ts';

/** A band of the page, in pixels from its top. */
export interface DialogView {
  top: number;
  height: number;
}

/**
 * Where dialogs centre, for a page framed at its full height: in the part of the frame on screen
 * rather than in the middle of the frame.
 */
export const DialogViewContext = React.createContext<DialogView | null>(null);

export interface DialogProps {
  open: boolean;
  /** Escape or a press outside. */
  onClose: () => void;
  /** The question. */
  title: string;
  /** Its answers, verbs: never "OK". The action last. */
  actions?: React.ReactNode;
  /** 480 at most; `wide` for what shares. */
  wide?: boolean;
  /** For what is written at length: the whole screen of a phone, with a button to close it. */
  full?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * One decision, in the browser's top layer: the focus stays in it and comes back after. A sheet at
 * the bottom of a phone, or its whole screen with `full`. What can be undone opens none.
 */
export function Dialog({
  open,
  onClose,
  title,
  actions,
  wide = false,
  full = false,
  className,
  children,
}: DialogProps) {
  const titleId = React.useId();
  const t = useSharedMessages().common;
  const view = React.useContext(DialogViewContext);
  const [element, setElement] = React.useState<HTMLDialogElement | null>(null);
  React.useEffect(() => {
    if (!element || !open) return;
    element.showModal();
    return () => element.close();
  }, [element, open]);
  if (!open) return null;
  return (
    <dialog
      ref={setElement}
      data-screen
      aria-labelledby={titleId}
      style={
        view
          ? {
              top: view.top,
              bottom: `calc(100% - ${view.top + view.height}px)`,
              maxHeight: view.height - 32,
            }
          : undefined
      }
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A press on the backdrop is one on the dialog itself, beside its box.
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        const outside =
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom;
        if (outside) onClose();
      }}
      className={cn(
        'fixed inset-0 m-auto h-fit max-h-[calc(100%-32px)] w-[min(480px,calc(100%-32px))] max-w-none animate-sheet overflow-auto rounded-box bg-white p-7 text-ink shadow-front backdrop:bg-backdrop',
        'phone:inset-x-2 phone:top-auto phone:bottom-[calc(8px+env(safe-area-inset-bottom))] phone:w-[calc(100%-16px)] phone:pt-3',
        wide && 'w-[min(560px,calc(100%-32px))]',
        full &&
          'phone:inset-0 phone:m-0 phone:h-dvh phone:max-h-dvh phone:w-full phone:rounded-none phone:pt-[max(20px,env(safe-area-inset-top))]',
        className,
      )}
    >
      <PortalContext.Provider value={element}>
        {!full && (
          <div
            aria-hidden
            className="mx-auto mt-1 mb-3 hidden h-1 w-11 rounded-full bg-handle phone:block"
          />
        )}
        <h2
          id={titleId}
          className={cn('wrap-anywhere text-balance text-title', full && 'phone:pr-12')}
        >
          {title}
        </h2>
        {children && <div className="mt-4 grid grid-cols-1 gap-4">{children}</div>}
        {actions && (
          // A long form scrolls, its answers stay.
          <div className="sticky -bottom-7 -mx-7 mt-4 -mb-7 flex flex-wrap justify-end gap-2 bg-white px-7 pt-3 pb-7 phone:grid phone:auto-cols-fr phone:grid-flow-col phone:*:h-14 phone:*:rounded-box phone:*:px-3">
            {actions}
          </div>
        )}
        {full && (
          // Last, so that the dialog's focus goes to what is in it.
          <IconButton
            icon={XIcon}
            weight="bold"
            label={t.close}
            onClick={onClose}
            className="absolute top-[max(12px,env(safe-area-inset-top))] right-3 hidden phone:grid"
          />
        )}
      </PortalContext.Provider>
    </dialog>
  );
}
