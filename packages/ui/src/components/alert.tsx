import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export const alertVariants = cva(
  [
    'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current',
    // An action (`AlertAction`): a third column, at the end of the line.
    'has-[[data-slot=alert-action]]:grid-cols-[0_1fr_auto] has-[>svg]:has-[[data-slot=alert-action]]:grid-cols-[calc(var(--spacing)*4)_1fr_auto]',
  ],
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground',
        /** Gray, for what is worth knowing but no news (pictures held back): no colour of its own. */
        muted:
          'border-transparent bg-muted text-foreground *:data-[slot=alert-description]:text-muted-foreground [&>svg]:text-muted-foreground',
        info: 'border-info/25 bg-info-soft text-info-foreground *:data-[slot=alert-description]:text-info-foreground/90',
        success:
          'border-success/25 bg-success-soft text-success-foreground *:data-[slot=alert-description]:text-success-foreground/90',
        warning:
          'border-warning/40 bg-warning-soft text-warning-foreground *:data-[slot=alert-description]:text-warning-foreground/90',
        danger:
          'border-danger/25 bg-danger-soft text-danger-foreground *:data-[slot=alert-description]:text-danger-foreground/90',
        /** Alias of `danger`. */
        destructive:
          'border-danger/25 bg-danger-soft text-danger-foreground *:data-[slot=alert-description]:text-danger-foreground/90',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface AlertProps
  extends React.ComponentProps<'div'>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn('col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight', className)}
      {...props}
    />
  );
}

export function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        'col-start-2 grid justify-items-start gap-1 text-muted-foreground text-sm [&_p]:leading-relaxed',
        className,
      )}
      {...props}
    />
  );
}

/**
 * What the alert asks to do (a `Button`, size `sm`), at the end of its line, beside its title
 * and description: "Your domain is ready — Create an address".
 */
export function AlertAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-action"
      className={cn(
        'col-start-3 row-span-2 row-start-1 flex items-center gap-2 self-center pl-3',
        className,
      )}
      {...props}
    />
  );
}
