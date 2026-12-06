import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface SegmentedOption<Value extends string> {
  value: Value;
  /** Its name: read by screen readers, and shown as a tooltip when only the icon is drawn. */
  label: string;
  icon?: React.ReactNode;
}

export interface SegmentedControlProps<Value extends string> {
  /** Accessible name of the group, e.g. "Layout". */
  label: string;
  value: Value;
  onValueChange: (value: Value) => void;
  options: readonly SegmentedOption<Value>[];
  /** Draws the icons only (each option must have one); labels stay for screen readers. */
  iconOnly?: boolean;
  /** For a `FormField`'s `htmlFor`. */
  id?: string;
  className?: string;
}

/** A few exclusive ways to show the same thing (list or cards), side by side in one control. */
export function SegmentedControl<Value extends string>({
  label,
  value,
  onValueChange,
  options,
  iconOnly = false,
  id,
  className,
}: SegmentedControlProps<Value>) {
  return (
    <ToggleGroupPrimitive.Root
      id={id}
      type="single"
      aria-label={label}
      value={value}
      // A segmented control always has one value: clicking the current one keeps it.
      onValueChange={(next) => next && onValueChange(next as Value)}
      data-slot="segmented-control"
      className={cn(
        'inline-flex shrink-0 items-center gap-0.5 rounded-md bg-muted p-0.5',
        className,
      )}
    >
      {options.map((option) => (
        <ToggleGroupPrimitive.Item
          key={option.value}
          value={option.value}
          aria-label={option.label}
          title={iconOnly ? option.label : undefined}
          className={cn(
            'inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-2.5 font-medium text-muted-foreground text-sm outline-none transition-colors focus-ring',
            'hover:text-foreground data-[state=on]:bg-foreground data-[state=on]:text-background',
            "[&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
          )}
        >
          {option.icon}
          {!iconOnly && option.label}
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}
