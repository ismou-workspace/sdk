import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Spinner } from './spinner.tsx';

export interface Toast {
  /** A new one replaces the old. */
  id: string;
  /** What just happened. */
  text: string;
  /** Takes it back. The toast stays: whoever shows it takes it away once that is done. */
  onUndo?: () => void;
  /** Does again what failed, said in the colour of danger. Never with `onUndo`. */
  onRetry?: () => void;
  /** It is being taken back: the button says so, and the toast waits. */
  busy?: boolean;
  /** Milliseconds it stays, over the 8 s with Undo and 4 s without. */
  duration?: number;
}

/** With Undo, 8 s; without, 4. */
const SHOWN = { undo: 8000, plain: 4000 };

/**
 * One message at a time, above the bar: ink, with Undo when it can be. It waits while the pointer
 * or the focus is on it.
 */
export function Toasts({
  toast,
  onDismiss,
  className,
}: {
  toast: Toast | undefined;
  onDismiss: () => void;
  className?: string;
}) {
  const t = useSharedMessages().common;
  const [held, setHeld] = React.useState(false);
  const dismiss = React.useRef(onDismiss);
  dismiss.current = onDismiss;
  const id = toast?.id;
  const shown = toast?.duration ?? (toast?.onUndo || toast?.onRetry ? SHOWN.undo : SHOWN.plain);
  const waits = held || toast?.busy === true;
  React.useEffect(() => {
    if (id === undefined || waits) return;
    const timer = setTimeout(() => dismiss.current(), shown);
    return () => clearTimeout(timer);
  }, [id, shown, waits]);

  const act = toast?.onUndo ?? toast?.onRetry;

  return (
    <div role="status" className={cn('flex justify-center', className)}>
      {toast && (
        // biome-ignore lint/a11y/noStaticElementInteractions: it only holds the clock.
        <div
          key={toast.id}
          data-on-ink
          data-over
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          className={cn(
            'inline-flex min-h-11 max-w-full animate-rise items-center gap-3 rounded-control py-1 pl-5 text-white shadow-float',
            toast.onRetry ? 'bg-coral-ink' : 'bg-ink',
            act ? 'pr-1' : 'pr-5',
          )}
        >
          <span className="wrap-anywhere text-balance py-1 leading-5">{toast.text}</span>
          {act && (
            <button
              type="button"
              onClick={act}
              aria-busy={toast.busy || undefined}
              className="hit inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-segment bg-white/15 px-4 font-medium hoverable:bg-white/25 aria-busy:pointer-events-none"
            >
              {toast.busy && <Spinner className="size-4" />}
              {toast.onRetry ? t.retry : t.undo}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
