import type * as React from 'react';
import { usePageTitle } from './document-title.tsx';

export interface PageHeaderProps {
  title: React.ReactNode;
  /** The page's name in the browser tab, when `title` is not plain text. */
  documentTitle?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

/**
 * The page's title, what it is about, and its actions. Spaced by the page's `Stack`, like any
 * block. The same size beside a detail panel: the page stays the same page. Its title also
 * names the browser tab: "Projects | Drive · Ismou".
 */
export function PageHeader({ title, documentTitle, description, actions }: PageHeaderProps) {
  usePageTitle(documentTitle ?? (typeof title === 'string' ? title : undefined));
  return (
    <div data-slot="page-header" className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="truncate font-semibold text-3xl tracking-tight">{title}</h1>
        {description && (
          <p className="truncate text-muted-foreground text-sm tabular-nums" aria-live="polite">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
