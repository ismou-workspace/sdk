import type * as React from 'react';
import { cn } from '../lib/cn.ts';

/** The surface of a panel, shared by everything that sits on the canvas as one (the search bar). */
export const PANEL_SURFACE_CLASS_NAME = 'rounded-2xl bg-panel shadow-lg shadow-foreground/5';

export interface PanelProps extends React.ComponentProps<'div'> {
  /** Its content scrolls inside it; otherwise the content handles its own scrolling. */
  scroll?: boolean;
  /** Slides in from the right when it mounts, e.g. a detail opened beside a list. */
  appear?: boolean;
  /**
   * Runs to the edges of a window whose frame someone else draws (a browser extension's popup):
   * no corners nor shadow of its own, the window's own corners round it, so they stay concentric
   * whatever the browser.
   */
  flush?: boolean;
}

/**
 * A surface of the application frame: rounded, on the page canvas. `AppFrame` puts a page in one
 * panel; a page with `layout="panels"` lays out its own, side by side (a list, then a detail).
 * Floating elements of the page (a `SelectionBar`) are placed against the panel, whatever its
 * scroll.
 */
export function Panel({
  scroll = false,
  appear = false,
  flush = false,
  className,
  children,
  ...props
}: PanelProps) {
  return (
    <div
      data-slot="panel"
      className={cn(
        'relative min-h-0 min-w-0 overflow-hidden',
        flush ? 'bg-panel' : PANEL_SURFACE_CLASS_NAME,
        appear && 'fade-in-0 slide-in-from-right-2 animate-in duration-200',
        className,
      )}
      {...props}
    >
      {scroll ? (
        // Its content ends past the assistant's bar, when one floats over the panels.
        <div className="scrollbar-quiet h-full overflow-y-auto pb-(--frame-clearance)">
          {children}
        </div>
      ) : (
        children
      )}
    </div>
  );
}

/**
 * A few controls of the page in its panel's top-right corner, over the content (a new
 * conversation's switches): icon buttons, a select, side by side.
 */
export function PanelCorner({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="panel-corner"
      className={cn('absolute top-3 right-3 z-20 flex items-center gap-1', className)}
      {...props}
    />
  );
}
