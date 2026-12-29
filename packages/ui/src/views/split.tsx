import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';

export interface SplitProps {
  list: React.ReactNode;
  /** What is open; nothing yet when absent. */
  reading?: React.ReactNode;
  /** A phone shows one then the other: back to the list. */
  onBack: () => void;
  /** The page's head carries the way back: no button of the reading's own. */
  backInPage?: boolean;
  className?: string;
}

/** A list at the left, what is open at the right; one after the other on a phone. */
export function Split({ list, reading, onBack, backInPage = false, className }: SplitProps) {
  const t = useSharedMessages().common;
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(300px,380px)_minmax(0,1fr)] items-start gap-7 narrow:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] narrow:gap-4 phone:grid-cols-1',
        className,
      )}
    >
      {/* The rows' own 8 px of padding bring their faces level with the page's title. */}
      <div className={cn('-ml-2 min-w-0', Boolean(reading) && 'phone:hidden')}>{list}</div>
      {reading && (
        <div className="grid min-w-0 gap-2 desk:sticky desk:top-7">
          {!backInPage && (
            <IconButton
              icon={ArrowLeftIcon}
              label={t.back}
              weight="bold"
              variant="mist"
              onClick={onBack}
              className="desk:hidden"
            />
          )}
          {reading}
        </div>
      )}
    </div>
  );
}

/**
 * What is read, on a surface: its head, then a column 600 wide at most which the text, the photo
 * and the attachment share.
 */
export function Reader({
  head,
  notices,
  title,
  titleInPage = false,
  className,
  children,
}: {
  /** Who, when, and the actions. */
  head?: React.ReactNode;
  /** Situations about the thing: full width, above the title. */
  notices?: React.ReactNode;
  title: string;
  /** The page's head carries the title on a phone: it is said to readers only there. */
  titleInPage?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <article
      data-surface
      className={cn(
        'min-w-0 rounded-box bg-white p-7 shadow-rest phone:px-5 phone:pt-5',
        className,
      )}
    >
      {head && (
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 phone:mb-4">
          {head}
        </header>
      )}
      {notices && <div className="mb-4 grid gap-2">{notices}</div>}
      <div className="grid max-w-[600px] gap-4 pb-4">
        <h2 className={cn('text-title text-balance wrap-anywhere', titleInPage && 'phone:sr-only')}>
          {title}
        </h2>
        {children}
      </div>
    </article>
  );
}
