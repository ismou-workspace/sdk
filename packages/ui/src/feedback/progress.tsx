import { cn } from '../lib/cn.ts';

export interface ProgressProps {
  /** 0 to 100. */
  value: number;
  /** What it measures, for screen readers. */
  label: string;
  className?: string;
}

/** A bar of 8 that fills in ink. */
export function Progress({ value, label, className }: ProgressProps) {
  const done = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(done)}
      className={cn('h-2 overflow-hidden rounded-word bg-track', className)}
    >
      <div
        className="h-full origin-left rounded-word bg-ink transition-[scale] duration-move ease-move"
        style={{ scale: `${done / 100} 1` }}
      />
    </div>
  );
}
