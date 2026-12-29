import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface LabelledProps {
  /** The field's name, above it: never a placeholder. */
  label: string;
  /** How to do well, read before any error. */
  help?: React.ReactNode;
  /** What to do about it; give it once the field is left. */
  error?: string | undefined;
  /** Said to readers only: the field's name is its placeholder, or the page says it already. */
  hideLabel?: boolean;
  className?: string;
}

/** The border and the halo of anything one writes in, or that stands for it. */
export const fieldBox =
  'field-border border-edge bg-white transition-[border-color,box-shadow] duration-quick hoverable:border-grey focus-within:border-ink focus-within:shadow-halo has-aria-invalid:border-coral aria-invalid:border-coral has-disabled:opacity-[0.38] disabled:opacity-[0.38]';

/** The ids of a field's help and error, for `aria-describedby`. */
export function describedBy(id: string, { help, error }: Pick<LabelledProps, 'help' | 'error'>) {
  const ids = [help ? `${id}-help` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ');
  return ids || undefined;
}

/** A name above a control, its help and its error below. */
export function Labelled({
  id,
  label,
  help,
  error,
  hideLabel = false,
  group = false,
  className,
  children,
}: LabelledProps & {
  id: string;
  /** The control is several things: the name is the group's, not a `<label>`. */
  group?: boolean;
  children: React.ReactNode;
}) {
  const Name = group ? 'span' : 'label';
  return (
    <div
      className={cn('grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2', className)}
      {...(group && { role: 'group', 'aria-labelledby': `${id}-label` })}
    >
      <Name
        id={`${id}-label`}
        {...(!group && { htmlFor: id })}
        className={cn('font-medium', hideLabel && 'sr-only')}
      >
        {label}
      </Name>
      {children}
      {help && (
        <small id={`${id}-help`} className="text-grey text-small on-light:text-ink">
          {help}
        </small>
      )}
      {error && (
        <small id={`${id}-error`} role="alert" className="text-coral-ink text-small">
          {error}
        </small>
      )}
    </div>
  );
}
