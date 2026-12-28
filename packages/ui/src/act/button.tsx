import type { Icon } from '@phosphor-icons/react';
import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { Spinner } from '../feedback/spinner.tsx';
import { cn } from '../lib/cn.ts';

export const buttonStyles = cva(
  'relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium tracking-snug transition-[background-color,box-shadow,scale,opacity] duration-quick active:scale-[0.97] aria-busy:pointer-events-none disabled:cursor-not-allowed disabled:opacity-[0.38] disabled:active:scale-100',
  {
    variants: {
      variant: {
        /** The one action of a surface. */
        ink: 'bg-ink text-white hoverable:bg-ink-soft',
        /** The second. */
        tint: 'tint-hover bg-tint-soft text-tint-ink',
        /** Everything else. */
        mist: 'bg-mist text-ink hoverable:bg-mist-deep',
        /** It warns. */
        danger: 'bg-coral-soft text-coral-ink hoverable:bg-coral-press',
        /** On a tinted light: it lifts instead of changing colour. */
        white: 'bg-white text-ink hoverable:shadow-lift',
        bare: 'text-ink hoverable:bg-veil',
      },
      size: {
        default: 'h-11 rounded-control px-5',
        /** Alone at the bottom of a screen. */
        large: 'h-14 rounded-box px-7 text-reading',
        /** In a row. */
        small: 'hit h-8 rounded-small px-[13px] text-small',
      },
      wide: { true: 'w-full' },
    },
    defaultVariants: { variant: 'mist', size: 'default' },
  },
);

interface Shared extends VariantProps<typeof buttonStyles> {
  icon?: Icon;
  /** Something is under way: a spinner takes the icon's place and nothing answers. */
  busy?: boolean;
}

export type ButtonProps = Shared &
  (
    | (React.ComponentProps<'button'> & { href?: never })
    | (React.ComponentProps<'a'> & { href: string })
  );

/** One verb. With `href` it is a link that looks like a button. */
export function Button({
  variant,
  size,
  wide,
  icon: Drawing,
  busy = false,
  className,
  children,
  ...props
}: ButtonProps) {
  const content = (
    <>
      {busy ? (
        <Spinner />
      ) : (
        Drawing && (
          <Drawing aria-hidden weight="bold" className={size === 'small' ? 'size-4' : 'size-5'} />
        )
      )}
      {children}
    </>
  );
  const shared = {
    className: cn(buttonStyles({ variant, size, wide }), className),
    'data-ink': variant === 'ink' ? true : undefined,
    'aria-busy': busy || undefined,
  };
  if (props.href !== undefined) {
    return (
      <a {...props} {...shared}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" {...props} {...shared}>
      {content}
    </button>
  );
}
