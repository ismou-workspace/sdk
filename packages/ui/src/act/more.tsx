import { CaretDownIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface MoreProps extends Omit<React.ComponentProps<'details'>, 'title'> {
  /** What it holds, named: "Copy, send later". Never "Advanced". */
  label: string;
}

/** Fields few people fill, folded on one line that names them. One level: nothing folds inside. */
export function More({ label, className, children, ...props }: MoreProps) {
  return (
    <details className={cn('group/more', className)} {...props}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control font-medium [&::-webkit-details-marker]:hidden">
        {label}
        <CaretDownIcon
          aria-hidden
          weight="bold"
          className="size-3.5 transition-[rotate] duration-quick group-open/more:rotate-180"
        />
      </summary>
      <div className="grid gap-4 pt-1">{children}</div>
    </details>
  );
}
