import { Dialog as DialogPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { DialogCloseButton, DialogOverlay } from './dialog.tsx';

/** A dialog sliding from the right edge, for a detail or a review over a page. */
export function Sheet(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="sheet" {...props} />;
}

export interface SheetContentProps
  extends Omit<React.ComponentProps<typeof DialogPrimitive.Content>, 'forceMount'> {
  /** `md` for a detail, `lg` for a review with more to read. */
  size?: 'md' | 'lg';
  /**
   * Its content stays mounted, hidden, while the sheet is closed: a frame it holds keeps its page
   * (the assistant's conversation). Only for a `Sheet` with `modal={false}`: a modal one would
   * hide the page from assistive technologies even while closed. It has no overlay.
   */
  keepMounted?: boolean;
}

/** Full height, flush with the right edge: a `SheetHeader`, a `SheetBody`, maybe a `SheetFooter`. */
export function SheetContent({
  size = 'md',
  keepMounted = false,
  className,
  children,
  ...props
}: SheetContentProps) {
  const forceMount = keepMounted ? (true as const) : undefined;
  return (
    <DialogPrimitive.Portal forceMount={forceMount}>
      {!keepMounted && <DialogOverlay />}
      <DialogPrimitive.Content
        data-slot="sheet-content"
        forceMount={forceMount}
        className={cn(
          'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right fixed inset-y-0 right-0 z-50 flex h-svh w-full flex-col border-l bg-popover text-popover-foreground shadow-lg outline-none duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in',
          size === 'md' ? 'sm:max-w-lg' : 'sm:max-w-xl',
          keepMounted && 'data-[state=closed]:hidden',
          className,
        )}
        {...props}
      >
        {children}
        <DialogCloseButton />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export interface SheetHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
}

/** The sheet's title and what it is about, above a hairline. */
export function SheetHeader({ title, description }: SheetHeaderProps) {
  return (
    <div data-slot="sheet-header" className="flex flex-col gap-1 border-b px-6 pt-5 pr-12 pb-4">
      <DialogPrimitive.Title className="font-semibold text-lg leading-none">
        {title}
      </DialogPrimitive.Title>
      {description ? (
        <DialogPrimitive.Description className="text-muted-foreground text-sm">
          {description}
        </DialogPrimitive.Description>
      ) : null}
    </div>
  );
}

/** The scrolling content of the sheet; its sections are spaced like a panel's. */
export function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-body"
      className={cn('flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6', className)}
      {...props}
    />
  );
}

/** Pinned under the body, above a hairline: the decision. */
export function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn('flex flex-col gap-3 border-t px-6 py-4', className)}
      {...props}
    />
  );
}
