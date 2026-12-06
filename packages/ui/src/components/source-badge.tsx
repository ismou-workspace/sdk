import { GlobeSimpleIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface SourceBadgeProps {
  /** The page it cites. */
  href: string;
  /** The page's title, shown on hover; the site's name shows otherwise. */
  title?: string;
  /** The site's small icon; a globe without one, or when it fails to load. */
  iconUrl?: string;
  className?: string;
}

/** The site's name, without its `www.`: what a source is called in a sentence. */
function siteName(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch {
    return href;
  }
}

/**
 * A source cited in a text, inline: a small rounded link with the site's icon and name, opening
 * the page in a new tab.
 */
export function SourceBadge({ href, title, iconUrl, className }: SourceBadgeProps) {
  const [iconFailed, setIconFailed] = React.useState(false);
  const site = siteName(href);
  return (
    <a
      data-slot="source-badge"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={title ? `${title} · ${site}` : site}
      className={cn(
        'inline-flex max-w-48 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 align-middle font-normal text-secondary-foreground text-xs no-underline outline-none transition-colors hover:bg-accent focus-ring',
        className,
      )}
    >
      {iconUrl && !iconFailed ? (
        <img
          src={iconUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setIconFailed(true)}
          className="size-3 shrink-0 rounded-sm"
        />
      ) : (
        <GlobeSimpleIcon aria-hidden className="size-3 shrink-0 text-muted-foreground" />
      )}
      <span className="truncate">{site}</span>
    </a>
  );
}
