import type { Icon, IconWeight } from '@phosphor-icons/react';
import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Tooltip } from '../show/tooltip.tsx';

const iconButton = cva(
  'relative grid shrink-0 place-items-center rounded-full transition-[background-color,box-shadow,scale,opacity] duration-quick active:scale-[0.94] disabled:cursor-default disabled:opacity-30 disabled:active:scale-100',
  {
    variants: {
      variant: {
        bare: 'hoverable:bg-veil aria-expanded:bg-veil',
        mist: 'bg-mist hoverable:bg-mist-deep',
        ink: 'bg-ink text-white hoverable:bg-ink-soft',
        white: 'bg-white hoverable:shadow-lift',
      },
      size: {
        default: 'size-11',
        /** On a picture, 4 from its edge. */
        small: 'hit size-8',
      },
    },
    defaultVariants: { variant: 'bare', size: 'default' },
  },
);

export interface IconButtonProps
  extends Omit<React.ComponentProps<'button'>, 'children'>,
    VariantProps<typeof iconButton> {
  icon: Icon;
  /** Its name: read by screen readers, and shown after a moment. */
  label: string;
  shortcut?: string;
  /** `bold` for the arrows, the cross, the plus and the dots. */
  weight?: IconWeight;
  /** Shown from the start: for the catalogue. */
  tooltipOpen?: boolean;
}

/**
 * A universal gesture (close, back, more): if the icon needs explaining, it is a `Button`. On
 * (`aria-pressed`), its icon fills; it never takes the ink.
 */
export function IconButton({
  icon: Drawing,
  label,
  shortcut,
  weight = 'regular',
  variant,
  size,
  tooltipOpen,
  className,
  ...props
}: IconButtonProps) {
  const pressed = props['aria-pressed'] === true || props['aria-pressed'] === 'true';
  return (
    <Tooltip label={label} shortcut={shortcut} open={tooltipOpen}>
      <button
        type="button"
        aria-label={label}
        data-ink={variant === 'ink' ? true : undefined}
        className={cn(iconButton({ variant, size }), className)}
        {...props}
      >
        <Drawing
          aria-hidden
          weight={pressed ? 'fill' : weight}
          className={size === 'small' ? 'size-[18px]' : 'size-5'}
        />
      </button>
    </Tooltip>
  );
}
