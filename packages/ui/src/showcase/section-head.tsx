import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface SectionHeadProps {
  title: string;
  /** A sentence at the right, level with the title's foot. */
  children?: React.ReactNode;
  /** Three at most, below. */
  columns?: readonly { title: string; text: string }[];
  className?: string;
}

/** The head of a section of a page that presents Ismou. */
export function SectionHead({ title, children, columns, className }: SectionHeadProps) {
  return (
    <div className={cn('grid gap-14 not-first:mt-42 phone:not-first:mt-22', className)}>
      <header className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-end gap-x-14 gap-y-5 narrow:grid-cols-1">
        <h2
          style={{ fontSize: 'clamp(40px, 6vw, 88px)', letterSpacing: '-0.05em' }}
          className="font-medium text-balance leading-[0.96]"
        >
          {title}
        </h2>
        {children && <p className="max-w-[34em] text-grey text-pretty text-reading">{children}</p>}
      </header>
      {columns && (
        <div className="grid grid-cols-3 gap-14 narrow:grid-cols-1 narrow:gap-7">
          {columns.slice(0, 3).map((column) => (
            <div key={column.title}>
              <h3 className="mb-2 text-balance text-title">{column.title}</h3>
              <p className="text-grey text-pretty">{column.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
