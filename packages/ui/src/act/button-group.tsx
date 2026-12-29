import type * as React from 'react';
import { cn } from '../lib/cn.ts';

/** Buttons that belong together: one grey pill, the buttons bare inside it. */
export function ButtonGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('inline-flex items-center rounded-control bg-mist', className)} {...props} />
  );
}
