import { Tooltip as Radix } from 'radix-ui';
import type * as React from 'react';
import { usePortalContainer } from '../lib/portal.ts';

export interface TooltipProps {
  /** The name of the button. */
  label: string;
  shortcut?: string | undefined;
  side?: 'top' | 'bottom';
  /** Shown from the start: for the catalogue. */
  open?: boolean | undefined;
  /** The button: it takes a ref and the props given to it. */
  children: React.ReactElement;
}

/** A round button's name, and its shortcut. Nothing one must read to go on, and none on a phone. */
export function Tooltip({ label, shortcut, side = 'top', open, children }: TooltipProps) {
  const container = usePortalContainer();
  return (
    <Radix.Provider delayDuration={350}>
      <Radix.Root {...(open !== undefined && { open })}>
        <Radix.Trigger asChild>{children}</Radix.Trigger>
        <Radix.Portal container={container}>
          <Radix.Content
            side={side}
            sideOffset={8}
            className="pointer-events-none z-tooltip flex h-8 animate-rise items-center gap-2 whitespace-nowrap rounded-full bg-ink px-[13px] font-medium text-small text-white phone:hidden [@media(hover:none)]:hidden"
          >
            {label}
            {shortcut && <kbd className="font-sans">{shortcut}</kbd>}
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>
    </Radix.Provider>
  );
}
