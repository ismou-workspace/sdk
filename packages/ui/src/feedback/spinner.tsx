import { cn } from '../lib/cn.ts';

export interface SpinnerProps {
  /** What is awaited, for screen readers; nothing when it is said beside it. */
  label?: string;
  className?: string;
}

export function Spinner({ label, className }: SpinnerProps) {
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role comes with the label.
    <span
      data-free-corners
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('spin-ring block size-5 shrink-0 animate-turn rounded-full', className)}
    />
  );
}
