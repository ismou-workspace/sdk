import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface ProgressRingProps {
  /** From 0 to 100. */
  value: number;
  /** Accessible name, e.g. "Uploading 3 files". */
  label: string;
  /** Drawn in the middle of the ring: an icon, or a short count (the seconds a code has left). */
  children?: React.ReactNode;
  /** `sm` (the default, 28px) fits an icon button; `md` (36px) holds a two-digit count. */
  size?: 'sm' | 'md';
  /** `success` once done, `danger` when something failed; the ring and its mark take it. */
  tone?: 'primary' | 'success' | 'danger';
  className?: string;
}

const RADIUS = 10;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** How far a task went, as a ring around a small mark: fits in an icon button. */
const TONES = {
  primary: 'stroke-primary',
  success: 'stroke-success text-success-foreground',
  danger: 'stroke-danger text-danger-foreground',
} as const;

export function ProgressRing({
  value,
  label,
  children,
  tone = 'primary',
  size = 'sm',
  className,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      data-slot="progress-ring"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center font-medium text-xs tabular-nums [&>svg:not([data-ring])]:size-3.5',
        size === 'sm' ? 'size-7' : 'size-9',
        tone !== 'primary' && TONES[tone],
        className,
      )}
    >
      <svg
        data-ring=""
        aria-hidden
        viewBox="0 0 24 24"
        className="absolute inset-0 size-full -rotate-90"
      >
        <circle cx="12" cy="12" r={RADIUS} fill="none" strokeWidth="2.5" className="stroke-muted" />
        <circle
          cx="12"
          cy="12"
          r={RADIUS}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - clamped / 100)}
          className={cn(TONES[tone], 'transition-[stroke-dashoffset] duration-300 ease-out')}
        />
      </svg>
      {children}
    </span>
  );
}
