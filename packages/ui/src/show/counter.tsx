import { cn } from '../lib/cn.ts';

export interface CounterProps {
  value: number;
  /** What is counted, for screen readers: "3 unread". */
  label?: string;
  className?: string;
}

/** A count in ink; past 99, "99+". */
export function Counter({ value, label, className }: CounterProps) {
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role comes with the label.
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      className={cn(
        'inline-block h-6 min-w-6 shrink-0 rounded-full bg-ink px-[7px] text-center font-medium text-small text-white tabular-nums leading-6',
        className,
      )}
    >
      {value > 99 ? '99+' : value}
    </span>
  );
}
