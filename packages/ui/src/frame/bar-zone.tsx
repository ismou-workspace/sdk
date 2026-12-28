import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface BarZoneProps {
  /** What opens above the bar: results, her answer, a message. */
  above?: React.ReactNode;
  /** Artemis, standing on the bar. She ducks while something is open above it. */
  perched?: React.ReactNode;
  /** The bar, or what takes its place: the selection's, the places to drop into. */
  children: React.ReactNode;
  /** Where the zone is, when it isn't the window's bottom. */
  className?: string;
}

/**
 * The bar's place: at the bottom, centred, 680 wide at most. Whatever takes the bar's place keeps
 * its rectangle. On a phone, 8 from the edges, and the keyboard carries it.
 */
export function BarZone({ above, perched, children, className }: BarZoneProps) {
  return (
    <div
      className={cn(
        'group/zone -translate-x-1/2 fixed bottom-[calc(20px+env(safe-area-inset-bottom))] left-1/2 z-bar w-[min(680px,calc(100%-32px))] phone:bottom-[calc(8px+env(safe-area-inset-bottom))] phone:w-[calc(100%-16px)]',
        className,
      )}
    >
      {above && <div className="mb-3 grid grid-cols-[minmax(0,1fr)] gap-2">{above}</div>}
      <div className="vt-bar relative">
        {perched && (
          <div className="absolute right-[62px] bottom-[51px] z-local-1 transition-[translate,opacity,visibility] duration-move ease-move group-has-[[aria-expanded=true]]/zone:invisible group-has-[[data-over]]/zone:invisible group-has-[[aria-expanded=true]]/zone:translate-y-3 group-has-[[data-over]]/zone:translate-y-3 group-has-[[aria-expanded=true]]/zone:opacity-0 group-has-[[data-over]]/zone:opacity-0">
            {perched}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
