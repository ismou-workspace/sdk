import { cn } from '../lib/cn.ts';

/** The length of the circle of radius 18. */
const AROUND = 2 * Math.PI * 18;

export interface RingProps {
  /** 0 to 100. */
  value: number;
  /** In pixels: 32 in a message, 28 for a code, 88 for a summary. */
  size?: number;
  /** Coral: time is short. */
  urgent?: boolean;
  /** What it measures; nothing when the figure is written beside it. */
  label?: string;
  className?: string;
}

/** How far along, as a ring. */
export function Ring({ value, size = 32, urgent = false, label, className }: RingProps) {
  const done = Math.min(100, Math.max(0, value)) / 100;
  return (
    <svg
      viewBox="0 0 44 44"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size }}
      className={cn('shrink-0 -rotate-90 fill-none stroke-4', className)}
    >
      <circle cx="22" cy="22" r="18" className="stroke-track" />
      <circle
        cx="22"
        cy="22"
        r="18"
        strokeLinecap="round"
        strokeDasharray={`${done * AROUND} ${AROUND}`}
        className={cn(
          'transition-[stroke-dasharray] duration-move ease-move',
          urgent ? 'stroke-coral' : 'stroke-ink',
        )}
      />
    </svg>
  );
}
