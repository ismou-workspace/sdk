import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface EmptyProps {
  /** What will come here. */
  title: string;
  /** How. */
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

/** Nothing yet: what will come here and how. No drawing, no excuse. */
export function Empty({ title, children, action, className }: EmptyProps) {
  return (
    <div
      className={cn('grid justify-items-center gap-2 px-7 py-18 text-center text-grey', className)}
    >
      <b className="text-balance font-medium text-ink text-title">{title}</b>
      {children && <p>{children}</p>}
      {action && <div className="mt-3 flex flex-wrap justify-center gap-2 text-ink">{action}</div>}
    </div>
  );
}
