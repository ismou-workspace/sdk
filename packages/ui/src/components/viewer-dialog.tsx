import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretLeftIcon, CaretRightIcon, XIcon } from '@phosphor-icons/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

export interface ViewerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What is shown, e.g. the file's name. */
  title: React.ReactNode;
  /** A short line beside the title, e.g. its size and type. */
  description?: React.ReactNode;
  /** Buttons at the right of the bar, before Close (download, share...). */
  actions?: React.ReactNode;
  /** The previous item of the list, when there is one: a side arrow, and ←. */
  onPrevious?: () => void;
  /** The next item of the list, when there is one: a side arrow, and →. */
  onNext?: () => void;
  /** The thing itself: a `ViewerImage`, a `ViewerVideo`, or an `EmptyState`. */
  children: React.ReactNode;
}

/** Light controls on the tinted backdrop of the viewer. */
const VIEWER_BUTTON_CLASS_NAME =
  'text-background/80 hover:bg-background/10 hover:text-background focus-visible:ring-background/40';

/**
 * Shows one thing (a picture, a video) over the whole page, on a tinted, blurred backdrop: its
 * name and actions in a bar on top, arrows to its neighbours in the list. Escape or a click
 * beside the thing closes it.
 */
export function ViewerDialog({
  open,
  onOpenChange,
  title,
  description,
  actions,
  onPrevious,
  onNext,
  children,
}: ViewerDialogProps) {
  const t = useSharedMessages();
  function handleKeyDown(event: React.KeyboardEvent) {
    // A video playing has the arrows to itself: they seek.
    if (event.target instanceof HTMLMediaElement) return;
    if (event.key === 'ArrowLeft' && onPrevious) {
      event.preventDefault();
      onPrevious();
    } else if (event.key === 'ArrowRight' && onNext) {
      event.preventDefault();
      onNext();
    }
  }

  // The content covers the page (Radix keeps it taking the pointer, over the backdrop): a click
  // on its empty parts (the bar around the title and buttons included), beside the thing shown
  // and the controls, is a click on the backdrop.
  function handleClick(event: React.MouseEvent) {
    if (event.target instanceof HTMLElement && event.target.dataset.viewerBlank !== undefined) {
      onOpenChange(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          data-slot="viewer-backdrop"
          className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-foreground/60 backdrop-blur-xl data-[state=closed]:animate-out data-[state=open]:animate-in"
        />
        <DialogPrimitive.Content
          data-slot="viewer-dialog"
          data-viewer-blank
          onKeyDown={handleKeyDown}
          onClick={handleClick}
          className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 flex flex-col text-background outline-none duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in"
        >
          <div data-viewer-blank className="flex h-14 shrink-0 items-center gap-3 px-4">
            <div data-viewer-blank className="flex min-w-0 flex-1 flex-col">
              <DialogPrimitive.Title className="w-fit max-w-full truncate font-medium text-sm">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="w-fit max-w-full truncate text-background/60 text-xs">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {t.ui.viewer.preview}
                </DialogPrimitive.Description>
              )}
            </div>
            <div data-viewer-blank className="flex items-center gap-1">
              {actions}
              <DialogPrimitive.Close asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t.common.close}
                  title={t.common.close}
                  className={VIEWER_BUTTON_CLASS_NAME}
                >
                  <XIcon />
                </Button>
              </DialogPrimitive.Close>
            </div>
          </div>
          <div
            data-viewer-blank
            className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-16"
          >
            {children}
            {onPrevious && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.common.previous}
                title={t.common.previous}
                onClick={onPrevious}
                className={cn('absolute top-1/2 left-3 -translate-y-1/2', VIEWER_BUTTON_CLASS_NAME)}
              >
                <CaretLeftIcon />
              </Button>
            )}
            {onNext && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.common.next}
                title={t.common.next}
                onClick={onNext}
                className={cn(
                  'absolute top-1/2 right-3 -translate-y-1/2',
                  VIEWER_BUTTON_CLASS_NAME,
                )}
              >
                <CaretRightIcon />
              </Button>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export interface ViewerActionProps extends React.ComponentProps<typeof Button> {
  /** Its accessible name and tooltip, e.g. "Download". */
  label: string;
}

/** An icon button of the viewer's bar, light on its dark backdrop. */
export function ViewerAction({ label, className, ...props }: ViewerActionProps) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      className={cn(VIEWER_BUTTON_CLASS_NAME, className)}
      {...props}
    />
  );
}

/** A picture in the viewer: as large as fits, never enlarged beyond its own size. */
export function ViewerImage({ className, alt, ...props }: React.ComponentProps<'img'>) {
  return (
    <img
      data-slot="viewer-image"
      alt={alt}
      draggable={false}
      className={cn('max-h-full max-w-full rounded-md object-contain shadow-2xl', className)}
      {...props}
    />
  );
}

/**
 * A video in the viewer, played by the browser with its own controls: as large as fits, never
 * enlarged beyond its own size.
 */
export function ViewerVideo({ className, ...props }: React.ComponentProps<'video'>) {
  return (
    <video
      data-slot="viewer-video"
      controls
      autoPlay
      className={cn('max-h-full max-w-full rounded-md shadow-2xl', className)}
      {...props}
    />
  );
}
