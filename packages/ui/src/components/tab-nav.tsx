import { Slot as SlotPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface TabNavProps extends React.ComponentProps<'nav'> {
  /** Accessible name of the navigation, e.g. "Settings". */
  label: string;
}

/**
 * The parts of one page, each at its own address (Settings: General, Memory, Administration):
 * `TabNavItem` links side by side over a rule, under the `PageHeader`.
 */
export function TabNav({ label, className, children, ...props }: TabNavProps) {
  return (
    <nav
      data-slot="tab-nav"
      aria-label={label}
      className={cn('flex items-center gap-5 overflow-x-auto border-b', className)}
      {...props}
    >
      {children}
    </nav>
  );
}

export interface TabNavItemProps extends React.ComponentProps<'a'> {
  /** The part shown: its label strong, underlined in the app's color, `aria-current="page"`. */
  active?: boolean;
  /** Render the child element (typically the router's `<Link>`) instead of an anchor. */
  asChild?: boolean;
}

/** One part of the page in a `TabNav`. */
export function TabNavItem({
  active = false,
  asChild = false,
  className,
  ...props
}: TabNavItemProps) {
  const Component = asChild ? SlotPrimitive.Slot : 'a';
  return (
    <Component
      data-slot="tab-nav-item"
      data-active={active ? '' : undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex h-10 shrink-0 items-center whitespace-nowrap rounded-sm font-medium text-muted-foreground text-sm outline-none transition-colors focus-ring hover:text-foreground',
        'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full data-active:text-foreground data-active:after:bg-primary',
        className,
      )}
      {...props}
    />
  );
}
