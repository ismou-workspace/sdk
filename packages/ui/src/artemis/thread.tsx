import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowDownIcon, DotsThreeIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { ContextMenu, Menu } from '../act/menu.tsx';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { useStickToBottom } from './use-stick-to-bottom.ts';

/**
 * The conversation: a white page, her at the left, you at the right, 6 between bubbles and 16
 * where the voice changes. It opens at its end and never moves under what is being read.
 * It has no scroller of its own: it is in an `AppPage`, whose page scrolls it (`float` holds
 * what stays over it).
 */
export function Thread({
  followKey,
  className,
  children,
}: {
  /** A message just sent: the thread glides to its end, once. */
  followKey?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useSharedMessages().ui.thread;
  const { contentRef, atEnd, scrollToLatest } = useStickToBottom(followKey);
  return (
    <div className={cn('relative flex flex-col', className)}>
      <div
        ref={contentRef}
        role="log"
        aria-label={t.label}
        className="flex flex-col gap-1.5 p-2 [&>[data-voice=her]+[data-voice=me]]:mt-2.5 [&>[data-voice=me]+[data-voice=her]]:mt-2.5"
      >
        {children}
      </div>
      {!atEnd && (
        // Sticky: it stays over the page's bottom while the thread is longer than the view.
        <IconButton
          icon={ArrowDownIcon}
          label={t.latest}
          weight="bold"
          variant="white"
          onClick={scrollToLatest}
          className="sticky bottom-39 self-center shadow-float"
        />
      )}
    </div>
  );
}

export type Voice = 'her' | 'me';

export interface BubbleProps {
  from: Voice;
  /** Copy, edit, again, what she did: on hover, or by a right click or a long press. */
  actions?: MenuItem[];
  /** A long answer, with its headings and lists. */
  rich?: boolean;
  /** A sign sitting on its corner (`Reaction`). */
  reaction?: React.ReactNode;
  /** Waiting to be read: grey. */
  queued?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** One message. No name and no picture: the side is enough. */
export function Bubble({
  from,
  actions,
  rich = false,
  reaction,
  queued = false,
  className,
  children,
}: BubbleProps) {
  const t = useSharedMessages().common;
  const mine = from === 'me';
  const bubble = (
    <div
      data-bubble
      data-surface
      className={cn(
        'relative w-fit max-w-full rounded-control px-[17px] py-2.5 wrap-anywhere',
        mine ? 'bg-ink text-white' : 'bg-white shadow-rest',
        queued && 'bg-mist-deep text-ink',
        rich && 'grid w-full max-w-130 grid-cols-1 gap-3 px-5 py-4 phone:max-w-full',
        // A 40 px bridge to the "…": moving to it keeps the bubble's hover.
        actions &&
          "after:absolute after:inset-y-0 after:content-[''] " +
            (mine ? 'after:-left-10 after:right-full' : 'after:-right-10 after:left-full'),
        className,
      )}
    >
      {children}
      {reaction && <span className="absolute -bottom-3.5 left-auto right-2">{reaction}</span>}
    </div>
  );
  return (
    <div
      data-voice={from}
      className={cn(
        'group/bubble relative flex max-w-[80%]',
        mine ? 'self-end' : 'self-start',
        rich && 'w-full max-w-130 phone:max-w-full',
        reaction && 'mb-3',
      )}
    >
      {actions ? <ContextMenu items={actions}>{bubble}</ContextMenu> : bubble}
      {actions && (
        // Out of the row: beside the bubble, so the bubble keeps its width and its place.
        <span
          className={cn(
            'absolute bottom-1.5 opacity-0 transition-opacity duration-quick group-focus-within/bubble:opacity-100 group-hover/bubble:opacity-100 phone:hidden',
            mine ? 'right-full mr-1' : 'left-full ml-1',
          )}
        >
          <Menu
            items={actions}
            align={mine ? 'end' : 'start'}
            trigger={
              <IconButton icon={DotsThreeIcon} label={t.moreActions} weight="bold" size="small" />
            }
          />
        </span>
      )}
    </div>
  );
}
