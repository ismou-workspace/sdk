import type { Icon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';
import { platformIcon } from '../lib/platform-icons.ts';

export interface SourceProps {
  /** The mark of where it lives: a Phosphor icon, or one of the platform's by name. */
  icon: Icon | string;
  /** "At Google": read and shown on hover. */
  label: string;
  className?: string;
}

/**
 * A small grey mark beside the name of what lives elsewhere. What is at home bears none, and with
 * one source there is none anywhere.
 */
export function Source({ icon, label, className }: SourceProps) {
  const Drawing = typeof icon === 'string' ? platformIcon(icon) : icon;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid size-5 shrink-0 place-items-center text-grey on-light:text-ink',
        className,
      )}
    >
      <Drawing aria-hidden weight="bold" className="size-4" />
    </span>
  );
}
