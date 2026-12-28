import * as React from 'react';
import { type Held, useDrag, useDropPlace } from '../act/drag.tsx';
import { ContextMenu } from '../act/menu.tsx';
import type { RowPick } from '../act/row-selection.ts';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';

/** What a tile or a row of files takes beside what it shows. */
export interface TileExtras {
  /** Its own page: a real link, so Ctrl click and a middle click open it in a new tab. */
  href?: string;
  /** Attributes of its `li`: what it is dragged by, its id for the marquee. */
  tile?: React.ComponentPropsWithRef<'li'> & { [data: `data-${string}`]: string | undefined };
  /** Held and carried to a place, inside a `DragArea`. */
  drag?: Held | undefined;
  /** A place things are dropped on: its id, unique on the page. */
  drop?: string | undefined;
}

/** How long a finger rests before it picks. */
export const HOLD_MS = 500;

const picks = (event: React.KeyboardEvent) =>
  !event.ctrlKey && !event.metaKey && (event.key === ' ' || event.key.toLowerCase() === 'x');

/**
 * What opens a thing: a link when it has an address, a button otherwise. Once something is picked a
 * press picks; Shift picks up to it; `Space` and `X` pick.
 */
export function TileOpen({
  href,
  onOpen,
  selection,
  ...props
}: Omit<React.HTMLAttributes<HTMLElement>, 'onClick' | 'onKeyDown'> & {
  href?: string | undefined;
  onOpen: () => void;
  selection?: RowPick | undefined;
}) {
  const onClick = (event: React.MouseEvent) => {
    if (selection && (selection.choosing || event.shiftKey)) {
      event.preventDefault();
      selection.onPick({ range: event.shiftKey });
      return;
    }
    // The browser's own: a new tab or window.
    if (href !== undefined && (event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    onOpen();
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (selection && picks(event)) {
      event.preventDefault();
      selection.onPick({ range: event.shiftKey });
    }
  };
  return href === undefined ? (
    <button type="button" {...props} onClick={onClick} onKeyDown={onKeyDown} />
  ) : (
    <a {...props} href={href} draggable={false} onClick={onClick} onKeyDown={onKeyDown} />
  );
}

/**
 * A tile's `li`: a right click opens its actions; a finger resting on it picks it instead.
 */
export function Tiled({
  actions,
  selection,
  tile,
  drag,
  drop,
  children,
}: {
  actions?: MenuItem[] | undefined;
  selection?: RowPick | undefined;
  tile?: TileExtras['tile'];
  drag?: TileExtras['drag'];
  drop?: TileExtras['drop'];
  children: React.ReactElement<React.ComponentPropsWithRef<'li'>>;
}) {
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const finger = React.useRef(false);
  const held = React.useRef(false);
  const release = () => clearTimeout(timer.current);
  React.useEffect(() => release, []);
  const id = React.useId();
  const carried = useDrag(drag ?? { id, label: '' }, { disabled: !drag });
  const place = useDropPlace(drop ?? id, { disabled: !drop });
  const { ref: given, ...rest } = tile ?? {};
  const ref = React.useCallback(
    (node: HTMLLIElement | null) => {
      if (drag) carried.ref(node);
      if (drop) place.ref(node);
      if (typeof given === 'function') given(node);
      else if (given) given.current = node;
    },
    [drag, drop, carried.ref, place.ref, given],
  );
  const own = children.props;
  const element = React.cloneElement(children, {
    ...rest,
    ...own,
    ...(drag && carried.props),
    ...(place.aimed && { 'data-aimed': true }),
    ...((drag || drop || given) && { ref }),
    className: cn(own.className, place.aimed && 'shadow-picked', carried.held && 'opacity-50'),
    onPointerDown: (event: React.PointerEvent<HTMLLIElement>) => {
      finger.current = event.pointerType === 'touch';
      held.current = false;
      if (!finger.current) return;
      // Keeps a right click's menu from opening under a finger.
      event.preventDefault();
      if (!selection) return;
      release();
      timer.current = setTimeout(() => {
        held.current = true;
        selection.onPick();
      }, HOLD_MS);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onPointerLeave: release,
    onContextMenu: (event: React.MouseEvent<HTMLLIElement>) => {
      if (finger.current) event.preventDefault();
    },
    onClickCapture: (event: React.MouseEvent<HTMLLIElement>) => {
      // The release of a long press isn't a press.
      if (!held.current) return;
      held.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  });
  if (!actions || actions.length === 0) return element;
  return <ContextMenu items={actions}>{element}</ContextMenu>;
}

/** Past this many things, those out of sight aren't drawn. */
export const LONG_LIST = 300;
export const unseen = '[content-visibility:auto] [contain-intrinsic-size:auto_230px]';
