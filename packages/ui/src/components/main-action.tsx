import { PlusIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { MainActionPlacementContext } from '../layout/app-frame-context.ts';
import { cn } from '../lib/cn.ts';
import { Button, type ButtonProps } from './button.tsx';

export interface MainActionProps
  extends Omit<ButtonProps, 'variant' | 'size' | 'asChild' | 'aria-label' | 'children'> {
  /** What the button does, e.g. "New contact": printed beside the icon, its accessible name. */
  label: string;
  /** The icon. Defaults to a plus. */
  icon?: React.ReactNode;
}

/**
 * The app's main action ("New contact", "New event", "Compose"), the same on every page:
 * passed to `AppFrame`'s `action`. A primary `Button`: across the sidebar under the app's name,
 * its icon alone in the collapsed rail and in the bar of narrow screens (the label then its
 * accessible name and tooltip). It may open a menu (inside a `DropdownMenuTrigger asChild`).
 */
export function MainAction({ label, icon, className, ...props }: MainActionProps) {
  const iconOnly = React.useContext(MainActionPlacementContext) === 'icon';
  return (
    <Button
      data-slot="main-action"
      size={iconOnly ? 'icon' : 'default'}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      // Its icon alone (the rail, the narrow bar): a 40px square, the icon at 20px within it.
      className={cn(
        !iconOnly && 'w-full',
        iconOnly && "size-10 [&_svg:not([class*='size-'])]:size-5",
        className,
      )}
      {...props}
    >
      {icon ?? <PlusIcon />}
      {!iconOnly && label}
    </Button>
  );
}
