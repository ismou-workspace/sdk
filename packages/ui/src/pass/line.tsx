import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface PassLineProps {
  label: string;
  value: React.ReactNode;
  /** The value runs over several lines instead of being cut. */
  long?: boolean | undefined;
  /** A press on the name or the value: it copies it. */
  onPress?: (() => void) | undefined;
  className?: string | undefined;
  children?: React.ReactNode;
}

/** A line of a sheet of Pass: the name over the value, at most three buttons at the end. */
export function PassLine({ label, value, long, onPress, className, children }: PassLineProps) {
  const Words = onPress ? 'button' : 'div';
  return (
    <div
      className={cn('flex min-h-18 items-center gap-1 border-line not-first:border-t', className)}
    >
      <Words
        {...(onPress && { type: 'button' as const, onClick: onPress })}
        className="mr-2 min-w-0 flex-1 py-2 text-left"
      >
        <small className="block text-grey text-small on-light:text-ink">{label}</small>
        <b
          className={cn(
            'block font-medium text-reading tabular-nums',
            long ? 'wrap-anywhere whitespace-pre-wrap' : 'truncate',
          )}
        >
          {value}
        </b>
      </Words>
      {children}
    </div>
  );
}
