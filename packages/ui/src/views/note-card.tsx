import type { Tint } from '@ismou-workspace/contracts';
import { PushPinIcon } from '@phosphor-icons/react';
import * as React from 'react';
import type { RowPick } from '../act/row-selection.ts';
import { Check } from '../input/check.tsx';
import { cn } from '../lib/cn.ts';
import type { AvatarProps } from '../show/avatar.tsx';
import { AvatarStack } from '../show/avatar-stack.tsx';
import { TileTools } from './wall.tsx';

export interface NoteItem {
  id: string;
  label: string;
  done: boolean;
}

export interface NoteCardProps {
  title: string;
  /** A chosen pastel; white without. */
  tint?: Tint;
  image?: string;
  /** Boxes, ticked without opening the note. */
  items?: readonly NoteItem[];
  onToggle?: (id: string, done: boolean) => void;
  /** Under the items, how many aren't shown: "2 more". */
  more?: string;
  onOpen: () => void;
  /** Its page: the card is then a real link, opened in a tab by a Ctrl press. */
  href?: string;
  /** A filled push-pin after the title, with these words. */
  pinned?: string;
  /** A line at the bottom: what it says at the left, who has access at the right. */
  foot?: {
    text?: React.ReactNode;
    people?: Pick<AvatarProps, 'name' | 'photo' | 'seed'>[];
  };
  /** Choosing several: a circle on hover, `X`, Ctrl or Shift, a long press. */
  selection?: RowPick;
  /** Its text, cut at 7 lines. */
  children?: React.ReactNode;
}

/** A finger held this long picks a card. */
const LONG_PRESS_MS = 500;

/** A note shown by what it says. */
export function NoteCard({
  title,
  tint,
  image,
  items,
  onToggle,
  more,
  onOpen,
  href,
  pinned,
  foot,
  selection,
  children,
}: NoteCardProps) {
  const press = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const long = React.useRef(false);
  const lift = () => clearTimeout(press.current);

  const open = (event: React.MouseEvent) => {
    const picking =
      selection && (long.current || selection.choosing || event.shiftKey || event.ctrlKey);
    // A Ctrl press on a link opens a tab, unless notes are being chosen.
    if (picking && !(href && event.ctrlKey && !selection.choosing && !long.current)) {
      event.preventDefault();
      if (!long.current) selection.onPick({ range: event.shiftKey });
      long.current = false;
      return;
    }
    if (href && (event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    onOpen();
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (selection && event.key.toLowerCase() === 'x' && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      selection.onPick({ range: event.shiftKey });
    }
  };
  // The whole card is the link's hit area (the pseudo-element), so the words stay on their line.
  const name = 'min-w-0 text-left after:absolute after:inset-0 after:rounded-box';

  return (
    <article
      data-surface
      data-tint={tint}
      aria-current={selection?.picked || undefined}
      onPointerDown={(event) => {
        long.current = false;
        if (selection && event.pointerType === 'touch') {
          press.current = setTimeout(() => {
            long.current = true;
            selection.onPick();
          }, LONG_PRESS_MS);
        }
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
      onPointerLeave={lift}
      className={cn(
        'group/tile relative break-inside-avoid rounded-box p-2 shadow-rest transition-[box-shadow,translate] duration-quick hoverable:-translate-y-0.5 hoverable:shadow-note',
        tint ? 'bg-tint-soft' : 'bg-white',
        selection?.picked && 'shadow-picked hoverable:shadow-picked',
      )}
    >
      {image && (
        <img
          src={image}
          alt=""
          loading="lazy"
          className="max-h-[230px] w-full rounded-inner object-cover"
        />
      )}
      <div className="p-3 phone:p-2">
        <h3 className="flex items-start justify-between gap-2 text-subtitle text-balance wrap-anywhere phone:text-reading">
          {href ? (
            <a href={href} onClick={open} onKeyDown={onKeyDown} className={cn('block', name)}>
              {title}
            </a>
          ) : (
            <button type="button" onClick={open} onKeyDown={onKeyDown} className={name}>
              {title}
            </button>
          )}
          {pinned && (
            <PushPinIcon
              weight="fill"
              role="img"
              aria-label={pinned}
              className="mt-0.75 size-4.5 shrink-0"
            />
          )}
        </h3>
        {children && (
          <div className="checklist mt-2 line-clamp-7 phone:text-small [&_:is(td,th)]:border-0 [&_:is(td,th)]:py-0.5 [&_:is(td,th)]:pr-4">
            {children}
          </div>
        )}
        {items && items.length > 0 && (
          <ul className="relative z-local-1 mt-2">
            {items.map((item) => (
              <li key={item.id}>
                <Check
                  checked={item.done}
                  onChange={(event) => onToggle?.(item.id, event.target.checked)}
                  disabled={!onToggle}
                  // A compact line: its hit area is the pseudo-element, which reaches past the row.
                  // On a pastel, the empty circle and what is ticked off take a darker grey.
                  className={cn(
                    'relative min-h-9 gap-3 phone:min-h-9 phone:gap-2 after:absolute after:inset-x-0 after:-inset-y-1',
                    tint && '[&_input:not(:checked)]:border-grey',
                  )}
                >
                  <span
                    className={cn(
                      item.done && ['line-through', tint ? 'text-ink-soft' : 'text-grey'],
                    )}
                  >
                    {item.label}
                  </span>
                </Check>
              </li>
            ))}
          </ul>
        )}
        {more && <small className="text-grey text-small">{more}</small>}
        {foot && (foot.text || (foot.people && foot.people.length > 0)) && (
          <div className="mt-3 flex min-h-7 items-center justify-between gap-2">
            <small className="min-w-0 truncate text-grey text-small">{foot.text}</small>
            {foot.people && foot.people.length > 0 && (
              <AvatarStack people={foot.people} size={28} />
            )}
          </div>
        )}
      </div>
      <TileTools name={title} selection={selection} className="inset-x-3 top-3" />
    </article>
  );
}

/** Notes in columns of 270, two on a phone. */
export function NoteGrid({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'columns-[270px] gap-4 *:mb-4 phone:columns-2 phone:gap-2 phone:*:mb-2',
        className,
      )}
      {...props}
    />
  );
}
