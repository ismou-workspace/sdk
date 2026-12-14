import { cva, type VariantProps } from 'class-variance-authority';
import { Slot as SlotPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-full border px-2 py-0.5 font-medium text-xs transition-colors focus-visible:border-ring focus-ring [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        /** The app's colour, softly: its pale tint and its text (a plain chip, never a solid block). */
        default: 'border-transparent bg-primary-soft text-primary-dark',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'text-foreground',
        /** A quiet chip in a list of tags (permissions, rights). */
        tag: 'border-transparent bg-secondary font-normal text-secondary-foreground',
        /** An outlined chip in a list of tags. */
        'tag-outline': 'font-normal text-foreground',
        /** A remark beside a name ("You", "Info"): outlined and muted. */
        subtle: 'font-normal text-muted-foreground',
        info: 'border-transparent bg-info-soft text-info-foreground',
        success: 'border-transparent bg-success-soft text-success-foreground',
        warning: 'border-transparent bg-warning-soft text-warning-foreground',
        danger: 'border-transparent bg-danger-soft text-danger-foreground',
        /** Alias of `danger`. */
        destructive: 'border-transparent bg-danger-soft text-danger-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.ComponentProps<'span'>,
    VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

export function Badge({ className, variant, asChild = false, ...props }: BadgeProps) {
  const Comp = asChild ? SlotPrimitive.Slot : 'span';

  return (
    <Comp
      data-slot="badge"
      data-variant={variant ?? 'default'}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}
