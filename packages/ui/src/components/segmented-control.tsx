import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { useSlidingIndicator } from '../lib/use-sliding-indicator.ts';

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

const SELECTED_ITEM = '[data-slot="segmented-control-item"][data-state="on"]';

/**
 * A few exclusive ways to show the same thing (list or cards), side by side in one control: a
 * muted track, the chosen one on a raised white pill that slides to the next one chosen.
 */
export function SegmentedControl<Value extends string>({
  label,
  value,
  onValueChange,
  options,
  iconOnly = false,
  id,
  className,
}: SegmentedControlProps<Value>) {
  const listRef = React.useRef<HTMLDivElement>(null);
  const { box, animate } = useSlidingIndicator(listRef, SELECTED_ITEM);
  return (
    <ToggleGroupPrimitive.Root
      id={id}
      type="single"
      aria-label={label}
      value={value}
      // A segmented control always has one value: clicking the current one keeps it.
      onValueChange={(next) => next && onValueChange(next as Value)}
      ref={listRef}
      data-slot="segmented-control"
      // Once measured, the pill draws the chosen one's background, instead of the item itself.
      data-indicator={box ? '' : undefined}
      className={cn(
        'group/segmented relative inline-flex shrink-0 items-center gap-1 rounded-lg bg-muted p-1',
        className,
      )}
    >
      {box && (
        <span
          aria-hidden
          data-slot="segmented-control-indicator"
          className={cn(
            'pointer-events-none absolute top-0 left-0 rounded-md bg-panel shadow-xs',
            animate && 'transition-all duration-300 ease-out motion-reduce:transition-none',
          )}
          style={{
            translate: `${box.x}px ${box.y}px`,
            width: box.width,
            height: box.height,
          }}
        />
      )}
      {options.map((option) => (
        <ToggleGroupPrimitive.Item
          key={option.value}
          value={option.value}
          data-slot="segmented-control-item"
          aria-label={option.label}
          title={iconOnly ? option.label : undefined}
          className={cn(
            'relative inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-3 font-medium text-muted-foreground text-sm outline-none transition-colors focus-ring',
            'hover:text-foreground data-[state=on]:text-foreground',
            'data-[state=on]:bg-panel data-[state=on]:shadow-xs group-data-indicator/segmented:data-[state=on]:bg-transparent group-data-indicator/segmented:data-[state=on]:shadow-none',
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
