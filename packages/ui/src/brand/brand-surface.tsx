import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export type BrandSurfaceProps = React.ComponentProps<'div'>;

/**
 * The brand surface: the app's primary, flat, at its largest. Children render in white. An
 * accent: reserve it for the sign-in painted half and similar brand moments.
 */
export function BrandSurface({ className, ...props }: BrandSurfaceProps) {
  return (
    <div data-slot="brand-surface" className={cn('bg-primary text-white', className)} {...props} />
  );
}
