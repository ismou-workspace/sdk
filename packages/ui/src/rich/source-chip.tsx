import * as React from 'react';
import { cn } from '../lib/cn.ts';

/** Where a sentence comes from: a pill right after what it proves, never a list at the end. */
export function SourceChip({
  name,
  href,
  icon,
  className,
}: {
  /** The site. */
  name: string;
  href: string;
  /** The site's icon; its initial stands for it without one, or when it doesn't load. */
  icon?: string | undefined;
  className?: string;
}) {
  const [broken, setBroken] = React.useState<string>();
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(
        'relative mx-0.5 inline-flex h-6 max-w-full items-center gap-1 rounded-full bg-mist-deep pr-2 pl-1 align-middle text-ink text-small hoverable:bg-line-deep after:absolute after:inset-x-0 after:-inset-y-2.5',
        className,
      )}
    >
      {icon && icon !== broken ? (
        <img
          data-free-corners
          src={icon}
          alt=""
          onError={() => setBroken(icon)}
          className="size-4 shrink-0 rounded-full"
        />
      ) : (
        <span
          aria-hidden
          data-free-corners
          data-tint="blue"
          data-tiny
          className="grid size-4 shrink-0 place-items-center rounded-full bg-tint-soft font-medium text-tint-ink text-tiny leading-4 uppercase"
        >
          {[...name][0]}
        </span>
      )}
      <span className="truncate">{name}</span>
    </a>
  );
}
