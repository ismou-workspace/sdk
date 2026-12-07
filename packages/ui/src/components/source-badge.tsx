import { GlobeSimpleIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface SourceBadgeProps {
  /** The page it cites. Without one, the badge only names where something comes from. */
  href?: string;
  /** What the badge says (an app's name); the site's name, read from `href`, otherwise. */
  label?: string;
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
 * Where something comes from, inline: a small rounded badge with an icon and a name. A source
 * cited in a text is a link opening the page in a new tab; without `href`, the badge only names
 * the source (the app providing a result).
 */
export function SourceBadge({ href, label, title, iconUrl, className }: SourceBadgeProps) {
  const [iconFailed, setIconFailed] = React.useState(false);
  const site = label ?? (href ? siteName(href) : '');
  const content = (
    <>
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
    </>
  );
  const shared = {
    'data-slot': 'source-badge',
    title: title ? `${title} · ${site}` : site,
  };
  const badgeClassName =
    'inline-flex max-w-48 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 align-middle font-normal text-secondary-foreground text-xs no-underline';
  if (!href) {
    return (
      <span {...shared} className={cn(badgeClassName, className)}>
        {content}
      </span>
    );
  }
  return (
    <a
      {...shared}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        badgeClassName,
        'outline-none transition-colors hover:bg-accent focus-ring',
        className,
      )}
    >
      {content}
    </a>
  );
}
