import { cn } from '../lib/cn.ts';

export interface UnreadDotProps {
  /** Read by screen readers ("Unread"); without it, the dot is decoration. */
  label?: string;
  className?: string;
}

/**
 * A small dot of the primary colour before what is new to the reader (an unread email's
 * sender): `Identity`'s `icon`.
 */
export function UnreadDot({ label, className }: UnreadDotProps) {
  return (
    <span
      data-slot="unread-dot"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      className={cn('inline-block size-2 shrink-0 rounded-full bg-primary', className)}
    />
  );
}
