import { PlusIcon } from '@phosphor-icons/react';
import { Slot as SlotPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface FabProps extends Omit<React.ComponentProps<'button'>, 'aria-label'> {
  /** What the button does, e.g. "New contact": its accessible name and tooltip. */
  label: string;
  /** The icon. Defaults to a plus. */
  icon?: React.ReactNode;
  /** Also prints the label next to the icon, on screens from the `sm` breakpoint. */
  extended?: boolean;
  /**
   * Render the child element (typically the router's `<Link>`, left empty) instead of a
   * button; it receives the icon and the label.
   */
  asChild?: boolean;
}

/**
 * The floating action button: the page's "add" action (new contact, enroll an app...). It
 * floats at the bottom-right of `AppFrame`'s main panel, inset by the frame gutter, so it never
 * covers the topbar or the sidebar; under the assistant's composer, beside it on wide screens
 * (its bottom level with the bar's). Painted with the primary texture. Render one per page,
 * inside the page content.
 */
export function Fab({
  label,
  icon,
  extended = false,
  asChild = false,
  className,
  children,
  ...props
}: FabProps) {
  const Comp = asChild ? SlotPrimitive.Slot : 'button';
  return (
    <Comp
      data-slot="fab"
      data-extended={extended || undefined}
      aria-label={label}
      title={label}
      {...(asChild ? {} : { type: 'button' as const })}
      className={cn(
        'absolute right-(--frame-fab-inset) bottom-(--frame-fab-floor) z-30 inline-flex h-14 min-w-14 select-none items-center justify-center gap-2 rounded-xl bg-primary px-4 font-medium text-primary-foreground text-sm outline-none',
        'shadow-[0_6px_16px_-4px_rgb(15_23_42/0.28),0_2px_4px_rgb(15_23_42/0.12)]',
        'transition-[transform,background-color,box-shadow] duration-150 ease-out hover:bg-primary-dark active:scale-95 active:shadow-[0_3px_8px_-2px_rgb(15_23_42/0.3)]',
        'focus-ring disabled:pointer-events-none disabled:opacity-50',
        'motion-reduce:transition-none motion-reduce:active:scale-100',
        "[&_svg:not([class*='size-'])]:size-6 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        extended && 'sm:pr-5 sm:pl-4',
        className,
      )}
      {...props}
    >
      <span aria-hidden className="flex">
        {icon ?? <PlusIcon />}
      </span>
      <SlotPrimitive.Slottable>{children}</SlotPrimitive.Slottable>
      {extended && (
        <span aria-hidden className="hidden sm:inline">
          {label}
        </span>
      )}
    </Comp>
  );
}
