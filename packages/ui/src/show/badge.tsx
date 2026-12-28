import type { StatusTone } from '@ismou-workspace/contracts';
import type { Icon } from '@phosphor-icons/react';
import { cva } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

const badge = cva(
  'inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-[13px] font-medium text-small',
  {
    variants: {
      tone: {
        neutral: 'bg-mist text-ink',
        info: 'bg-blue-soft text-blue-ink',
        success: 'bg-mint-soft text-mint-ink',
        warning: 'bg-butter-soft text-ink',
        danger: 'bg-coral-soft text-coral-ink',
        tint: 'bg-tint-soft text-tint-ink',
      },
    },
  },
);

export interface BadgeProps extends React.ComponentProps<'span'> {
  tone?: StatusTone | 'tint';
  icon?: Icon;
}

/** A state in one or two words. The colour never says it alone: a word or an icon does. */
export function Badge({
  tone = 'neutral',
  icon: Drawing,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span className={cn(badge({ tone }), className)} {...props}>
      {Drawing && <Drawing aria-hidden className="size-4" />}
      {children}
    </span>
  );
}
