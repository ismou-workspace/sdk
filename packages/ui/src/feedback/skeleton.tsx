import { cn } from '../lib/cn.ts';

/** The shape of what is coming. Give it the size of the thing. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-bone rounded-image bg-mist', className)} />;
}
