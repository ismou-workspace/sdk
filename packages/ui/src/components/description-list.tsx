import type * as React from 'react';
import { cn } from '../lib/cn.ts';

/** Properties of one thing, a label then its value on each line, with hairlines between. */
export function DescriptionList({ className, ...props }: React.ComponentProps<'dl'>) {
  return (
    <dl data-slot="description-list" className={cn('divide-y text-sm', className)} {...props} />
  );
}

export interface DescriptionItemProps {
  label: React.ReactNode;
  children: React.ReactNode;
  /** A small control at the end of the line, shown while the line is hovered or focused. */
  action?: React.ReactNode;
  /** One of the properties that matter most: its value stands out. */
  emphasis?: boolean;
}

/** One property of a `DescriptionList`. */
export function DescriptionItem({
  label,
  children,
  action,
  emphasis = false,
}: DescriptionItemProps) {
  return (
    <div
      data-slot="description-item"
      data-emphasis={emphasis || undefined}
      className="group/item flex items-center gap-3 py-2.5"
    >
      <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn('min-w-0 flex-1', emphasis && 'font-semibold')}>{children}</dd>
      {action && (
        <div className="flex shrink-0 text-muted-foreground opacity-0 transition-opacity focus-within:opacity-100 group-hover/item:opacity-100">
          {action}
        </div>
      )}
    </div>
  );
}
