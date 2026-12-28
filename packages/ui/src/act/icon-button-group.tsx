import type * as React from 'react';
import { cn } from '../lib/cn.ts';

/** Gestures that go together: one mist pill. What is on in it has a filled icon. */
export function IconButtonGroup({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: buttons that go together, not form fields.
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex rounded-full bg-mist *:hoverable:bg-mist-deep', className)}
    >
      {children}
    </div>
  );
}
