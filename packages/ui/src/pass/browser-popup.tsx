import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface BrowserPopupProps {
  /** The words at the top: this site, all. */
  words: React.ReactNode;
  /** The app's bar, at the bottom. */
  bar: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** A whole app 380 wide: its words, its list, its bar. It opens on the site one is on. */
export function BrowserPopup({ words, bar, children, className }: BrowserPopupProps) {
  const t = useSharedMessages().ui.browserPopup;
  return (
    <main
      aria-label={t.label}
      data-tint="lilac"
      className={cn(
        'light-page relative flex h-145 w-95 max-w-full flex-col overflow-hidden rounded-phone shadow-front',
        className,
      )}
    >
      <div className="px-4 pt-4 pb-3">{words}</div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-20">{children}</div>
      <div className="absolute inset-x-2 bottom-2">{bar}</div>
    </main>
  );
}
