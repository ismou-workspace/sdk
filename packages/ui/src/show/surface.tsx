import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface SurfaceProps extends React.ComponentProps<'div'> {
  /** `float` over the page (the default), `rest` flat on it. */
  elevation?: 'float' | 'rest';
  /** 8 for rows, 28 for text and fields; none for what draws its own margins. */
  padding?: 'none' | 'rows' | 'text';
}

/** The only card: white, radius 28. What it holds sits at 8 (radius 20) or at 28. */
export function Surface({
  elevation = 'float',
  padding = 'text',
  className,
  ...props
}: SurfaceProps) {
  return (
    <div
      data-surface
      className={cn(
        'min-w-0 rounded-box bg-white',
        elevation === 'float' ? 'shadow-float' : 'shadow-rest',
        padding === 'rows' && 'p-2',
        padding === 'text' && 'p-7',
        className,
      )}
      {...props}
    />
  );
}
