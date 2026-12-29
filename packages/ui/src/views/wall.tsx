import type { Tint } from '@ismou-workspace/contracts';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import { DotsThreeIcon, PlayIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { Menu } from '../act/menu.tsx';
import type { RowPick } from '../act/row-selection.ts';
import type { Kind } from '../brand/kind-icons.ts';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { KindIcon } from '../show/kind-icon.tsx';
import { PickCircle } from '../show/list.tsx';
import { justifyRows } from './justify.ts';
import { LONG_LIST, Tiled, type TileExtras, TileOpen, unseen } from './tile.tsx';

/** A photo, a film or a document among the others. */
export interface WallItem extends TileExtras {
  id: string;
  name: string;
  /** Written on a picture in place of its name: "Beach.jpg, in Google". */
  caption?: string;
  /** After a document's name: where it lives. */
  mark?: React.ReactNode;
  /** Its picture couldn't be drawn. */
  onImageError?: () => void;
  /** Width over height. */
  ratio: number;
  /** A photo, or a film's still. */
  image?: string;
  /** A document: its kind, and its first page drawn on the paper (`Paper`). */
  kind?: Kind;
  tint?: Tint;
  paper?: React.ReactNode;
  /** A film's or a sound's length, as written. */
  duration?: string;
  onOpen: () => void;
  selection?: RowPick;
  actions?: MenuItem[];
  /** Aimed at by what is being dropped. */
  aimed?: boolean;
}

/** The first page of a document, on a sheet of paper. A name in a `b` is its first line. */
export function Paper({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'pointer-events-none mx-2 mt-2 block min-h-0 flex-1 overflow-hidden rounded-t-image bg-white px-4 pt-4 text-grey text-small shadow-paper phone:px-3 phone:pt-3 [&>b]:mb-2 [&>b]:block [&>b]:text-subtitle [&>b]:text-ink',
        className,
      )}
      data-surface
      {...props}
    />
  );
}

/** The circle and the three dots over a tile, shown when aimed at. */
export function TileTools({
  name,
  selection,
  actions,
  className,
}: {
  name: string;
  selection?: RowPick | undefined;
  actions?: MenuItem[] | undefined;
  className?: string;
}) {
  const t = useSharedMessages().common;
  if (!selection && !actions) return null;
  return (
    <span
      className={cn(
        'pointer-events-none absolute inset-x-1 top-1 z-local-2 flex items-center justify-between opacity-0 transition-opacity duration-quick *:pointer-events-auto group-focus-within/tile:opacity-100 group-hover/tile:opacity-100',
        // A finger never hovers: the circles show once something is being picked.
        'phone:invisible',
        selection?.choosing && 'opacity-100 phone:visible',
        className,
      )}
    >
      {selection ? (
        <PickCircle
          checked={selection.picked}
          label={t.select(name)}
          onClick={(event) => selection.onPick({ range: event.shiftKey })}
          className="hit size-8 shadow-photo"
        />
      ) : (
        <span />
      )}
      {actions && (
        <Menu
          items={actions}
          align="end"
          trigger={
            <IconButton
              icon={DotsThreeIcon}
              label={t.actionsFor(name)}
              weight="bold"
              size="small"
              variant="white"
              className={cn('shadow-photo', selection?.choosing && 'phone:hidden')}
            />
          }
        />
      )}
    </span>
  );
}

function Tile({ item, named, long }: { item: WallItem; named: boolean; long: boolean }) {
  const t = useSharedMessages().common;
  const { selection, kind } = item;
  return (
    <Tiled
      actions={item.actions}
      selection={selection}
      tile={item.tile}
      drag={item.drag}
      drop={item.drop}
    >
      <li
        aria-current={selection?.picked || undefined}
        data-tint={item.tint}
        style={
          {
            '--ratio': item.ratio,
            flex: `${item.ratio} 1 calc(${item.ratio} * var(--row))`,
            aspectRatio: item.ratio,
          } as React.CSSProperties
        }
        className={cn(
          'group/tile relative min-w-0 rounded-inner transition-[box-shadow,scale] duration-quick',
          kind ? 'bg-tint-soft' : 'bg-mist',
          selection?.picked && 'shadow-picked',
          item.aimed && 'scale-[1.02] shadow-picked',
          long && unseen,
        )}
      >
        <TileOpen
          href={item.href}
          onOpen={item.onOpen}
          selection={selection}
          aria-label={selection?.choosing ? t.select(item.name) : item.name}
          className="flex size-full flex-col overflow-hidden rounded-inner text-left"
        >
          {item.image ? (
            <img
              src={item.image}
              alt=""
              loading="lazy"
              onError={item.onImageError}
              className="size-full object-cover"
            />
          ) : (
            item.paper
          )}
          {kind && !item.image && (
            <span className="flex w-full items-center gap-2 px-4 pt-3 pb-3.5 font-medium text-small phone:px-3 phone:pt-2 phone:pb-2.5">
              <KindIcon kind={kind} size={24} />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              {item.mark}
            </span>
          )}
        </TileOpen>
        {item.duration && (
          <span className="pointer-events-none absolute right-2 bottom-2 flex h-6 items-center gap-1 rounded-full bg-ink/80 px-[9px] font-medium text-small text-white">
            <PlayIcon aria-hidden weight="fill" className="size-3" />
            {item.duration}
          </span>
        )}
        {(item.image || !kind) && (
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute bottom-1 left-1 h-8 max-w-[calc(100%-8px)] truncate rounded-full bg-white px-[13px] font-medium text-small leading-8',
              !named &&
                'opacity-0 transition-opacity duration-quick group-focus-within/tile:opacity-100 group-hover/tile:opacity-100 phone:hidden',
            )}
          >
            {item.caption ?? item.name}
          </span>
        )}
        <TileTools name={item.name} selection={selection} actions={item.actions} />
      </li>
    </Tiled>
  );
}

export interface WallProps {
  items: readonly WallItem[];
  /** Names always written: the wall of people (`Faces`). */
  named?: boolean;
  label?: string;
  className?: string;
}

/**
 * Photos and documents in full rows, nothing cropped: about 230 high, 190 on a phone, 8 apart,
 * 4 on a phone.
 */
export function Wall({ items, named = false, label, className }: WallProps) {
  const list = React.useRef<HTMLUListElement>(null);
  const ratios = items.map((item) => item.ratio).join(' ');

  React.useLayoutEffect(() => {
    const element = list.current;
    if (!element || ratios === '') return;
    const lay = () => {
      const width = element.clientWidth;
      if (!width) return;
      const style = getComputedStyle(element);
      const target = Number.parseFloat(style.getPropertyValue('--row'));
      const gap = Number.parseFloat(style.columnGap) || 0;
      const sizes = justifyRows(ratios.split(' ').map(Number), width, target, gap);
      sizes.forEach((size, index) => {
        const tile = element.children[index] as HTMLElement;
        tile.style.flex = 'none';
        tile.style.width = `${size.width}px`;
        tile.style.height = `${size.height}px`;
        tile.style.aspectRatio = 'auto';
      });
    };
    lay();
    const observer = new ResizeObserver(lay);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ratios]);

  return (
    <ul
      ref={list}
      aria-label={label}
      className={cn(
        'flex flex-wrap gap-2 phone:gap-1',
        named ? '[--row:330px] phone:[--row:210px]' : '[--row:230px] phone:[--row:190px]',
        className,
      )}
    >
      {items.map((item) => (
        <Tile key={item.id} item={item} named={named} long={items.length > LONG_LIST} />
      ))}
    </ul>
  );
}

/** The wall of people: rows about 330 (210 on a phone), every name written. */
export function Faces(props: Omit<WallProps, 'named'>) {
  return <Wall {...props} named />;
}
