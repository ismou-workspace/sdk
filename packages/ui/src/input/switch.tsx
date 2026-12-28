import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface SwitchProps
  extends Omit<React.ComponentProps<'input'>, 'type' | 'role' | 'onChange' | 'className'> {
  /** What being on means. */
  label: React.ReactNode;
  hint?: React.ReactNode;
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
}

/** A setting that takes effect at once. The whole line answers. */
export function Switch({ label, hint, onCheckedChange, className, ...props }: SwitchProps) {
  return (
    <label
      className={cn(
        'flex min-h-14 cursor-pointer items-center justify-between gap-4 has-disabled:cursor-default has-disabled:opacity-[0.38]',
        className,
      )}
    >
      <span className="min-w-0">
        {label}
        {hint && <small className="block text-grey text-small on-light:text-ink">{hint}</small>}
      </span>
      <input
        {...props}
        type="checkbox"
        // biome-ignore lint/a11y/useAriaPropsForRole: a checkbox says itself whether it is checked.
        role="switch"
        data-boundary
        data-free-corners
        onChange={(event) => onCheckedChange?.(event.target.checked)}
        className="relative h-8 w-13 shrink-0 cursor-pointer appearance-none rounded-full bg-edge transition-[background-color] duration-move after:absolute after:top-1 after:left-1 after:h-6 after:w-6 after:rounded-full after:bg-white after:transition-[left,width] after:duration-move after:ease-bounce active:after:w-[30px] checked:bg-ink checked:after:left-6 checked:active:after:left-[18px] disabled:cursor-default"
      />
    </label>
  );
}
