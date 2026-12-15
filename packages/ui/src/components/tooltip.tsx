import { Tooltip as TooltipPrimitive } from 'radix-ui';
import * as React from 'react';

const TooltipScope = React.createContext(false);

/**
 * Tooltips side by side (the buttons of a `ButtonGroup`): once one shows, the next shows at once
 * as the pointer moves on.
 */
export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={400} skipDelayDuration={300}>
      <TooltipScope.Provider value={true}>{children}</TooltipScope.Provider>
    </TooltipPrimitive.Provider>
  );
}

export interface TooltipProps {
  /** What the control does, in a few words: "Reply all". */
  label: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** The control it names: an element accepting a ref and event handlers (a `Button`). */
  children: React.ReactElement;
}

/**
 * Names a control that shows only an icon, on hover and keyboard focus: a small pill of the
 * popover's surface beside it. An `IconButton` carries one already.
 */
export function Tooltip({ label, side = 'top', children }: TooltipProps) {
  const scoped = React.useContext(TooltipScope);
  const tooltip = (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          data-slot="tooltip"
          side={side}
          sideOffset={6}
          className="z-50 origin-(--radix-tooltip-content-transform-origin) motion-safe:data-[state=delayed-open]:animate-menu-in motion-safe:data-[state=instant-open]:animate-menu-in motion-safe:data-[state=closed]:animate-tooltip-out rounded-md border bg-popover px-2.5 py-1 font-medium text-popover-foreground text-xs shadow-md"
        >
          {label}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
  return scoped ? tooltip : <TooltipProvider>{tooltip}</TooltipProvider>;
}
