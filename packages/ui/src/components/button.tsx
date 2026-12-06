import { cva, type VariantProps } from 'class-variance-authority';
import { Slot as SlotPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Spinner } from './spinner.tsx';

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium text-sm outline-none transition-colors focus-visible:border-ring focus-ring disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-danger/20 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // The app's primary, flat: the one coloured control of a screen.
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary-dark',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        outline: 'border bg-card shadow-xs hover:bg-accent hover:text-accent-foreground',
        // A toggle (`aria-pressed`) shows it is on: accent ground, its icon in the primary.
        ghost:
          'hover:bg-accent hover:text-accent-foreground aria-pressed:bg-accent aria-pressed:text-primary',
        danger: 'bg-danger text-white shadow-xs hover:bg-danger/90 focus-visible:ring-danger/20',
        /** Alias of `danger`. */
        destructive:
          'bg-danger text-white shadow-xs hover:bg-danger/90 focus-visible:ring-danger/20',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 gap-1.5 px-3 has-[>svg]:px-2.5',
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        lg: 'h-10 px-6 has-[>svg]:px-4',
        icon: 'size-9',
        /** A compact icon button: row actions, panel bars. */
        'icon-sm': 'size-8',
        /** The smallest icon button: inside sidebar items and fields. */
        'icon-xs': 'size-6',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /**
   * An action in progress: a spinner before the label (in place of an icon button's icon: it
   * holds one), and the button disabled meanwhile.
   */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? SlotPrimitive.Slot : 'button';
  const spinning = loading && !asChild;
  // An icon button holds one icon: the spinner takes its place.
  const iconOnly = size?.startsWith('icon') ?? false;

  return (
    <Comp
      data-slot="button"
      data-variant={variant ?? 'default'}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {spinning && <Spinner className="text-current" />}
      {!(spinning && iconOnly) && <SlotPrimitive.Slottable>{children}</SlotPrimitive.Slottable>}
    </Comp>
  );
}
