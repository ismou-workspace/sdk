import type { Icon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { useSlidingIndicator } from '../lib/use-sliding-indicator.ts';

export interface SegmentsProps<V extends string> {
  /** Two to four; beyond, a `Select`. With `icon`, the label is only its name. */
  options: { value: V; label: string; icon?: Icon }[];
  value: V;
  onChange: (value: V) => void;
  label: string;
  /** In a form: the whole width, equal parts. */
  full?: boolean;
  className?: string;
}

/** A few ways to see the same thing. One is always chosen: one ink ground slides to it. */
export function Segments<V extends string>({
  options,
  value,
  onChange,
  label,
  full = false,
  className,
}: SegmentsProps<V>) {
  const list = React.useRef<HTMLDivElement>(null);
  const { box, animate } = useSlidingIndicator(list, '[aria-pressed="true"]');
  return (
    // biome-ignore lint/a11y/useSemanticElements: buttons that go together, not form fields.
    <div
      ref={list}
      role="group"
      aria-label={label}
      className={cn(
        'relative isolate flex h-9 max-w-full shrink-0 rounded-control bg-mist p-0.5',
        full ? 'w-full' : 'w-fit',
        className,
      )}
    >
      {box && (
        <span
          aria-hidden
          data-free-corners
          className={cn(
            'absolute top-0.5 bottom-0.5 left-0 rounded-segment bg-ink',
            animate && 'transition-[translate,width] duration-move ease-move',
          )}
          style={{ translate: `${box.x}px 0`, width: box.width }}
        />
      )}
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={chosen}
            aria-label={option.icon ? option.label : undefined}
            onClick={() => onChange(option.value)}
            className={cn(
              'hit relative z-local-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-segment font-medium text-grey transition-[color] duration-quick aria-pressed:text-white',
              // Its own ground takes over once the sliding one has arrived: what reads it sees ink.
              'aria-pressed:bg-ink aria-pressed:[transition:background-color_0s_linear_var(--time-move),color_var(--time-quick)]',
              option.icon ? 'w-9' : full ? 'min-w-0 flex-1 px-2' : 'px-3',
            )}
          >
            {option.icon ? (
              <option.icon aria-hidden weight={chosen ? 'fill' : 'regular'} className="size-5" />
            ) : (
              option.label
            )}
          </button>
        );
      })}
    </div>
  );
}
