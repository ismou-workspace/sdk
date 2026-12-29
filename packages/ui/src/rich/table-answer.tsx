import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Table, type TableProps } from '../show/table.tsx';

/**
 * The system's table in a box: three or four columns, a small place. A table already drawn (of
 * Markdown) is its children.
 */
export function TableAnswer({
  flat = false,
  ...props
}: (TableProps | { children: React.ReactNode; className?: string }) & {
  /** Inside a bubble: no card of its own. */
  flat?: boolean;
}) {
  return (
    <div
      {...(!flat && { 'data-surface': '' })}
      className={cn(
        'min-w-0',
        flat ? 'px-0 py-0' : 'rounded-box bg-white py-3 pr-5 pl-7 shadow-rest',
        props.className,
      )}
    >
      {'children' in props ? props.children : <Table {...props} className={undefined} />}
    </div>
  );
}
