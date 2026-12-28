import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretRightIcon, CheckIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { type Held, useDrag } from '../act/drag.tsx';
import { ContextMenu } from '../act/menu.tsx';
import type { RowPick } from '../act/row-selection.ts';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { Media, type MediaProps } from './media.tsx';

/** Rows one under the other, 4 apart, without rules. */
export function List({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul className={cn('grid gap-1 *:min-w-0', className)} {...props} />;
}

/** The title of a part of a list. */
export function GroupTitle({
  level = 2,
  className,
  ...props
}: React.ComponentProps<'h2'> & { level?: 2 | 3 | 4 }) {
  const Heading = `h${level}` as const;
  return (
    <Heading
      className={cn('pt-7 pb-3 font-medium text-subtitle first:pt-0', className)}
      {...props}
    />
  );
}

export interface RowProps {
  media?: MediaProps;
  title: React.ReactNode;
  /** A second line. */
  detail?: React.ReactNode;
  /** At the right: a date, a count, a badge. */
  end?: React.ReactNode;
  /** Buttons of the row, after the rest. */
  actions?: React.ReactNode;
  /** Opens what the row is, by a press anywhere on it. */
  onOpen?: () => void;
  /** Its address: with `onOpen`, a real link the app still opens itself. */
  href?: string;
  /** A chevron at the end: it opens a page. */
  chevron?: boolean;
  /** The one that is open. */
  current?: boolean;
  /** Aimed at by what is being dropped. */
  aimed?: boolean;
  selection?: RowPick;
  /** Its menu, by a right click. */
  menu?: MenuItem[];
  /** It may be held and dropped on a place of the bar, inside a `DragArea`. */
  drag?: Held | undefined;
  /** Marks the row for the keys of its list: `data-row`. */
  id?: string;
  /** Its name for the circle that picks it, when `title` isn't a text. */
  label?: string;
  className?: string;
}

/** A finger held this long picks a row. */
const LONG_PRESS_MS = 500;

/** A thing in a list: a picture, a name, a detail, something at the right. */
export function Row({
  media,
  title,
  detail,
  end,
  actions,
  onOpen,
  href,
  chevron = false,
  current = false,
  aimed = false,
  selection,
  menu,
  drag: held,
  id,
  label,
  className,
}: RowProps) {
  const t = useSharedMessages().common;
  const press = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const long = React.useRef(false);
  const size = detail ? 44 : 40;
  const name = label ?? (typeof title === 'string' ? title : '');
  const lift = () => clearTimeout(press.current);
  const drag = useDrag(held ?? { id: id ?? name, label: name }, { disabled: !held });

  const open = (event: React.MouseEvent) => {
    if (selection && (long.current || selection.choosing || event.shiftKey)) {
      event.preventDefault();
      if (!long.current) selection.onPick({ range: event.shiftKey });
      long.current = false;
      return;
    }
    // A link with `onOpen` stays in the page; a Ctrl press still opens a tab.
    if (href && onOpen) {
      if (event.metaKey || event.ctrlKey) return;
      event.preventDefault();
    }
    onOpen?.();
  };
  // The name's button covers the whole row: what is beside it stays above.
  const stretched =
    '-my-0.5 flex min-h-11 min-w-0 flex-1 flex-col justify-center text-left outline-offset-0 after:absolute after:inset-0 after:rounded-inner compact:-my-1.5 compact:flex-row compact:items-center compact:justify-start';
  const body = (
    <>
      <b className="block truncate font-medium compact:max-w-[46%] compact:shrink-0">{title}</b>
      {detail && (
        <small className="block truncate text-grey text-small on-light:text-ink group-aria-[current]/row:text-ink compact:min-w-0 compact:flex-1">
          {detail}
        </small>
      )}
    </>
  );
  const bodyClass = 'compact:flex compact:items-baseline compact:gap-3';

  const row = (
    <li
      {...(held && { ref: drag.ref, ...drag.props })}
      data-row={id}
      aria-current={current || undefined}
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
      onKeyDown={(event) => {
        if (selection && event.key.toLowerCase() === 'x' && !event.ctrlKey && !event.metaKey) {
          event.preventDefault();
          selection.onPick({ range: event.shiftKey });
        }
      }}
      className={cn(
        'group/row relative flex min-h-14 w-full items-center gap-3 rounded-inner p-2 transition-[background-color,box-shadow] duration-quick compact:min-h-11 compact:py-1.5',
        (onOpen || href || selection) &&
          'hoverable:bg-veil on-light:hoverable:bg-white on-light:hoverable:shadow-lift',
        (current || selection?.picked) &&
          'bg-tint-soft hoverable:bg-tint-soft on-light:hoverable:bg-tint-soft',
        aimed && 'ring-3 ring-ink',
        held && drag.held && 'opacity-30',
        className,
      )}
    >
      {media && (
        <span className="peer/media relative flex shrink-0">
          <Media {...media} size={size} className="compact:size-8!" />
        </span>
      )}
      {selection && (
        <PickCircle
          checked={selection.picked}
          label={t.select(name)}
          onClick={(event) => selection.onPick({ range: event.shiftKey })}
          className={cn(
            'absolute top-1/2 left-2 z-local-2 -translate-y-1/2 compact:size-8',
            !media && 'static translate-y-0',
            !selection.choosing &&
              media &&
              'opacity-0 focus-visible:opacity-100 peer-hover/media:opacity-100 hover:opacity-100 [@media(hover:none)]:pointer-events-none',
          )}
        />
      )}
      {href ? (
        <a href={href} onClick={open} className={cn(stretched, bodyClass)}>
          {body}
        </a>
      ) : onOpen || selection ? (
        <button type="button" onClick={open} className={cn(stretched, bodyClass)}>
          {body}
        </button>
      ) : (
        <span className={cn('min-w-0 flex-1', bodyClass)}>{body}</span>
      )}
      {end && (
        <span className="flex shrink-0 items-center gap-2 text-grey text-small tabular-nums on-light:text-ink">
          {end}
        </span>
      )}
      {actions && <span className="relative z-local-1 flex shrink-0 items-center">{actions}</span>}
      {chevron && <CaretRightIcon aria-hidden className="mr-2 size-4 shrink-0" />}
    </li>
  );
  return menu ? <ContextMenu items={menu}>{row}</ContextMenu> : row;
}

/** The circle that picks, in the place of the picture. */
export function PickCircle({
  checked,
  label,
  className,
  ...props
}: Omit<React.ComponentProps<'button'>, 'role' | 'aria-checked'> & {
  checked: boolean;
  label: string;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: the circle is drawn, not the system's box.
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      data-free-corners
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full transition-[opacity,background-color] duration-quick',
        checked
          ? 'bg-ink text-white'
          : 'bg-white text-edge [box-shadow:inset_0_0_0_1.5px_var(--color-edge)]',
        className,
      )}
      {...props}
    >
      <CheckIcon aria-hidden weight="bold" className="size-4" />
    </button>
  );
}
