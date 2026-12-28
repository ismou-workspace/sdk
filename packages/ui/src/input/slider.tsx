import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  disabled?: boolean;
  className?: string;
}

/** A value whose exact number matters little: ink up to it, anywhere on the track starts. */
export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  disabled,
  className,
}: SliderProps) {
  const done = ((value - min) / Math.max(1, max - min)) * 100;
  return (
    // The line a finger starts on is 44 high, the track 32.
    <label className={cn('flex h-11 w-full items-center', className)}>
      <input
        type="range"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        data-free-corners
        style={{ '--done': `${done}%` } as React.CSSProperties}
        className={cn(
          'h-8 w-full cursor-pointer appearance-none text-white rounded-full [background:linear-gradient(90deg,var(--color-ink)_var(--done),var(--color-track)_var(--done))] disabled:cursor-default disabled:opacity-[0.38]',
          '[&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:[box-shadow:0_0_0_4px_var(--color-ink)]',
          '[&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:[box-shadow:0_0_0_4px_var(--color-ink)]',
        )}
      />
    </label>
  );
}
