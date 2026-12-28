import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface FactsProps {
  /** A value one may change is an `EditInPlace`. */
  facts: { id: string; name: string; value: React.ReactNode }[];
  className?: string;
}

/** The properties of a thing: the name in grey, the value in ink. */
export function Facts({ facts, className }: FactsProps) {
  return (
    <dl
      className={cn('grid grid-cols-[minmax(80px,auto)_minmax(0,1fr)] gap-x-7 gap-y-3', className)}
    >
      {facts.map((fact) => (
        <React.Fragment key={fact.id}>
          <dt className="text-grey on-light:text-ink">{fact.name}</dt>
          <dd className="wrap-anywhere min-w-0">{fact.value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
