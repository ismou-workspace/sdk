import type * as React from 'react';
import { usePageTitle } from './document-title.tsx';

export interface PanelHeaderProps {
  title: React.ReactNode;
  /** The name in the browser tab, when `title` is not plain text. */
  documentTitle?: string;
  /** At the end of the title's line, whatever its length: closing the panel. */
  actions?: React.ReactNode;
}

/**
 * The head of a detail panel, beside the page's list: the item's title, smaller than the
 * page's own (`PageHeader`), on one line, cut short when long, its actions always on that line.
 * Its title names the browser tab while the item is open.
 */
export function PanelHeader({ title, documentTitle, actions }: PanelHeaderProps) {
  const text = documentTitle ?? (typeof title === 'string' ? title : undefined);
  usePageTitle(text);
  return (
    <div data-slot="panel-header" className="flex min-w-0 items-center justify-between gap-3">
      <h2 className="min-w-0 truncate font-semibold text-xl tracking-tight" title={text}>
        {title}
      </h2>
      {actions && <div className="-mr-1 flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  );
}
