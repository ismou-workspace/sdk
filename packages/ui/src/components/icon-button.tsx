import { CheckIcon, DotsThreeVerticalIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu.tsx';
import type { EntityMenuChoice } from './entity-menu.tsx';
import { Tooltip } from './tooltip.tsx';

export interface IconButtonProps
  extends Omit<React.ComponentProps<typeof Button>, 'size' | 'children' | 'aria-label'> {
  /** What it does, in a few words ("Reply all"): its accessible name and its tooltip. */
  label: string;
  /** A Phosphor icon. */
  icon: React.ReactNode;
  size?: 'icon' | 'icon-sm' | 'icon-xs';
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
}

/** A button showing only its icon, named by a tooltip on hover and focus. Ghost by default. */
export function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = 'icon-sm',
  tooltipSide,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip label={label} side={tooltipSide}>
      <Button type="button" variant={variant} size={size} aria-label={label} {...props}>
        {icon}
      </Button>
    </Tooltip>
  );
}

export interface MenuButtonProps extends Omit<IconButtonProps, 'icon' | 'onClick'> {
  /** Three dots, unless another icon says what the choices are about (a folder: "Move to"). */
  icon?: React.ReactNode;
  /** What it offers; a divider comes before each choice that `startsGroup`. */
  items: EntityMenuChoice[];
  align?: 'start' | 'center' | 'end';
}

/**
 * An icon button opening a few choices under it: the "More" of something that isn't an entity
 * (an alert's other options), or an action with choices of an `EntityActionGroup`.
 */
export function MenuButton({
  icon = <DotsThreeVerticalIcon />,
  items,
  align = 'end',
  className,
  disabled,
  ...props
}: MenuButtonProps) {
  const withIcons = items.some((item) => item.icon !== undefined);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={icon}
          disabled={disabled || items.length === 0}
          className={cn('data-[state=open]:bg-accent data-[state=open]:text-foreground', className)}
          {...props}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="max-w-72">
        {items.map((item, index) => (
          <React.Fragment key={item.id}>
            {item.startsGroup && index > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem disabled={item.disabled} onSelect={item.onSelect}>
              {withIcons
                ? item.icon
                : item.checked !== undefined && (
                    <CheckIcon className={cn(!item.checked && 'invisible')} />
                  )}
              <span className="truncate">{item.label}</span>
            </DropdownMenuItem>
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
