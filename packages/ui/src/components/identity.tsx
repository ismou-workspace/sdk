import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

const identityVariants = cva('flex min-w-0 items-center text-sm', {
  variants: {
    size: {
      /** Inline with text or in an option: a small mark, a plain name. */
      sm: 'gap-2',
      /** A row of a list: an avatar, a name in medium weight. */
      md: 'gap-3.5',
    },
  },
  defaultVariants: { size: 'md' },
});

export interface IdentityProps
  extends Omit<React.ComponentProps<'div'>, 'title'>,
    VariantProps<typeof identityVariants> {
  /** The avatar, icon or logo. */
  media?: React.ReactNode;
  /** The name: text, or a link. */
  title: React.ReactNode;
  /** A small icon on the name's line, before it (a file's type under its picture). */
  icon?: React.ReactNode;
  /** Shown after the name, e.g. a "You" badge. */
  badge?: React.ReactNode;
  /** The line under the name, muted (an email, an address). */
  description?: React.ReactNode;
  /**
   * How much the name and its line weigh in a row: `strong`, both bold (what is new: an unread
   * email's sender and subject); `plain`, the name in the body weight (what was seen).
   */
  emphasis?: 'strong' | 'plain';
}

/** Who or what an entity is: its picture, its name and what helps recognize it. */
export function Identity({
  media,
  title,
  icon,
  badge,
  description,
  size,
  emphasis,
  className,
  ...props
}: IdentityProps) {
  return (
    <div data-slot="identity" className={cn(identityVariants({ size }), className)} {...props}>
      {media && <span className="flex shrink-0">{media}</span>}
      <span className="flex min-w-0 flex-col">
        <span data-slot="identity-line" className="flex min-w-0 items-center gap-2">
          {icon && <span className="flex shrink-0">{icon}</span>}
          <span
            className={cn(
              'truncate',
              emphasis === 'strong'
                ? 'font-bold'
                : emphasis === 'plain'
                  ? 'font-normal'
                  : size !== 'sm' && 'font-medium',
            )}
          >
            {title}
          </span>
          {badge}
        </span>
        {description && (
          <span
            className={cn(
              'truncate text-muted-foreground text-xs',
              emphasis === 'strong' && 'font-bold',
            )}
          >
            {description}
          </span>
        )}
      </span>
    </div>
  );
}

export interface InlineIdentityProps {
  /** A small icon, e.g. an `AppIcon` of size `inline`. */
  media?: React.ReactNode;
  children: React.ReactNode;
}

/** A name with its icon inside a sentence: "via [icon] Contacts". */
export function InlineIdentity({ media, children }: InlineIdentityProps) {
  return (
    <span
      data-slot="inline-identity"
      className="inline-flex items-center gap-1 align-bottom font-medium text-foreground"
    >
      {media}
      {children}
    </span>
  );
}
