import { CheckCircleIcon, InfoIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Toaster as SonnerToaster, toast } from 'sonner';

/**
 * Shows a short-lived message: `toast('Saved')`, `toast.success(…)`, `toast.error(…)`, with an
 * optional `action: { label: 'Undo', onClick }`. `AppFrame` mounts the `Toaster` that renders it.
 */
export { toast };

/** Above the assistant's bar: its height, the frame's padding and the toasts' own gap. */
const RAISED_OFFSET = { bottom: '4.5rem' };

export interface ToasterProps {
  /** Toasts rise above the assistant's bar at the bottom of the frame, never covering it. */
  raised?: boolean;
}

/** Where toasts appear: one per app, already mounted by `AppFrame`. */
export function Toaster({ raised = false }: ToasterProps) {
  return (
    <SonnerToaster
      position="bottom-center"
      gap={8}
      {...(raised && { offset: RAISED_OFFSET, mobileOffset: RAISED_OFFSET })}
      icons={{
        success: <CheckCircleIcon weight="fill" className="size-4 text-success" />,
        error: <WarningCircleIcon weight="fill" className="size-4 text-danger" />,
        info: <InfoIcon weight="fill" className="size-4 text-muted-foreground" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-2.5 rounded-xl border bg-popover py-2.5 pr-2.5 pl-3.5 text-popover-foreground text-sm shadow-md sm:w-(--width)',
          title: 'min-w-0 font-medium',
          description: 'text-muted-foreground text-xs',
          icon: 'flex shrink-0 items-center',
          content: 'flex min-w-0 flex-1 flex-col gap-0.5',
          actionButton:
            'ml-auto inline-flex h-7 shrink-0 items-center rounded-md px-2.5 font-medium text-primary text-sm transition-colors hover:bg-accent',
          cancelButton:
            'inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-muted-foreground text-sm transition-colors hover:bg-accent',
        },
      }}
    />
  );
}
