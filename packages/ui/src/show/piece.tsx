import type * as React from 'react';
import { cn } from '../lib/cn.ts';

/**
 * A grey card in a column of its own, with what it holds at the start: an attachment, a key, a
 * line of a file. Its own button, if it has one, fills it.
 */
export function Piece({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex min-h-14 items-center gap-3 rounded-inner bg-mist p-2 pr-4 transition-[background-color] duration-quick hoverable:bg-mist-deep phone:pr-2',
        className,
      )}
      {...props}
    />
  );
}
