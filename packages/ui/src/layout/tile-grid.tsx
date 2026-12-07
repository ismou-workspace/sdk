import { Slot as SlotPrimitive } from 'radix-ui';
import * as React from 'react';
import type { PaletteColor } from '../brand/app-brands.ts';
import { CornerMark } from '../components/corner-mark.tsx';
import { DROP_TARGET_CLASS_NAME, type DropState } from '../components/drag-and-drop.tsx';
import { Skeleton } from '../components/skeleton.tsx';
import { cn } from '../lib/cn.ts';

/**
 * The card view of a list of entities (files, photos): the same entities as a `RowList`, as
 * tiles whose picture leads. Columns follow the width of the panel holding it, not the window,
 * so it fits beside a detail panel too.
 */
export function TileGrid({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <div className="@container">
      <ul
        data-slot="tile-grid"
        className={cn(
          'grid grid-cols-2 gap-3 @lg:grid-cols-3 @3xl:grid-cols-4 @5xl:grid-cols-5 @7xl:grid-cols-6',
          className,
        )}
        {...props}
      />
    </div>
  );
}

export interface TileProps extends Omit<React.ComponentProps<'li'>, 'color'> {
  /** The entity open beside the grid, or one of the entities picked for a common action. */
  selected?: boolean;
  /** The tile is a drop target (`useDropTarget`), like `RowListItem`'s `dropState`. */
  dropState?: DropState;
  /** Like `RowListItem`'s: on its way elsewhere (cut), faded. */
  dimmed?: boolean;
  /** A colour its entity carries (a note's): the tile takes its pale tint. */
  color?: PaletteColor | null;
}

/** The pale tint of each palette colour, for a tile of that colour. */
const TINTS: Readonly<Record<PaletteColor, string>> = {
  blue: 'bg-blue-soft',
  cyan: 'bg-cyan-soft',
  green: 'bg-green-soft',
  violet: 'bg-violet-soft',
  pink: 'bg-pink-soft',
  yellow: 'bg-yellow-soft',
  orange: 'bg-orange-soft',
  red: 'bg-red-soft',
};

/**
 * One tile: its `TileTarget` (the picture and the name), with its `TileAction` over it. Always
 * tinted; outlined on hover and while its menu is open; primary when selected (a click, Ctrl/⌘
 * or Shift and a click, or a band drawn over it picks it).
 */
export function Tile({
  selected = false,
  dropState,
  dimmed = false,
  color,
  className,
  ...props
}: TileProps) {
  return (
    <li
      data-slot="tile"
      data-selected={selected || undefined}
      data-drop={dropState}
      className={cn(
        'group/tile relative flex min-w-0 rounded-xl ring-1 ring-transparent ring-inset transition-colors',
        color ? TINTS[color] : 'bg-muted/60',
        'not-data-selected:hover:bg-accent not-data-selected:hover:ring-border not-data-selected:data-[state=open]:bg-accent not-data-selected:data-[state=open]:ring-border',
        'data-selected:bg-primary-soft data-selected:ring-primary',
        DROP_TARGET_CLASS_NAME,
        dimmed && 'opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export interface TileTargetProps extends React.ComponentProps<'button'> {
  /** Render the child element (a router `<Link>`, a `<button>`) as the tile's target. */
  asChild?: boolean;
}

/**
 * What opens the tile's entity: its picture (`TileMedia`), then its name on one line (an
 * `Identity`), the `TileAction` at its end. Without a picture (a folder), the line alone: a
 * compact tile.
 */
export function TileTarget({ asChild = false, className, ...props }: TileTargetProps) {
  const Comp = asChild ? SlotPrimitive.Slot : 'button';
  return (
    <Comp
      data-slot="tile-target"
      {...(asChild ? {} : { type: 'button' as const })}
      className={cn(
        'flex min-w-0 flex-1 flex-col gap-2 rounded-xl p-2 text-left text-sm outline-none focus-ring',
        // The name's line: its content (inside `p-1`) as tall as the `TileAction`'s button
        // (`icon-xs`, `size-6`), so that the icon (a `size-6` mark), the name and the button share
        // one centre; the name in medium weight, a little apart from its icon.
        '[&>[data-slot=identity]]:min-h-8 [&>[data-slot=identity]]:p-1 [&>[data-slot=identity]]:font-medium [&>[data-slot=identity]_[data-slot=identity-line]]:gap-2.5',
        // Room for the `TileAction` at the end of the line, only while it shows (always on
        // small screens; on others, while the tile is hovered, focused or its menu open).
        'max-sm:[&>[data-slot=identity]]:pr-8 sm:group-focus-within/tile:[&>[data-slot=identity]]:pr-8 sm:group-hover/tile:[&>[data-slot=identity]]:pr-8 sm:group-data-[state=open]/tile:[&>[data-slot=identity]]:pr-8 sm:group-has-data-[state=open]/tile:[&>[data-slot=identity]]:pr-8',
        // Being dragged (`useDragSource`): the tile stays in place, faded.
        'transition-opacity data-dragging:opacity-40',
        className,
      )}
      {...props}
    />
  );
}

export interface TileMediaProps {
  /** A picture (a thumbnail), whole; `children` stand in while it can't be loaded. */
  src?: string;
  /**
   * The picture sets the height, at its own ratio (a detail panel's preview). Otherwise every
   * tile of a grid has the same 4:3 field, the picture fitted whole inside it.
   */
  natural?: boolean;
  /**
   * How the picture sits in its field: `whole`, never cropped; `center` (a photo), filling the
   * field, cut around its middle; `top` (a document's first page), filling the field, cut from
   * the bottom so the page's top shows.
   */
  fit?: 'whole' | 'center' | 'top';
  /**
   * A mark saying something of the entity (a person: shared with you), in a disc centred on the
   * field's bottom-right corner, half over it.
   */
  badge?: React.ReactNode;
  /** A mark centred on a quiet field: shown without `src`, or when it fails to load. */
  children: React.ReactNode;
  className?: string;
}

/**
 * The picture of a tile: a thumbnail, or a mark centred on a quiet field. Whole by default: of
 * another ratio than the field's, it sits in its middle, the field around it. It may fill the
 * field instead, cut around its middle (`fit="center"`, a photo) or showing its top
 * (`fit="top"`, a page).
 */
export function TileMedia({
  src,
  natural = false,
  fit = 'whole',
  badge,
  children,
  className,
}: TileMediaProps) {
  const [failed, setFailed] = React.useState<string>();
  const shown = src && failed !== src;
  const field = (
    <div
      data-slot="tile-media"
      className={cn(
        'flex w-full items-center justify-center overflow-hidden rounded-md bg-panel',
        !(natural && shown) && 'aspect-4/3',
        className,
      )}
    >
      {shown ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          draggable={false}
          onError={() => setFailed(src)}
          className={cn(
            natural ? 'h-auto max-h-96 w-full' : 'size-full',
            {
              whole: 'object-contain',
              center: 'object-cover object-center',
              top: 'object-cover object-top',
            }[fit],
          )}
        />
      ) : (
        children
      )}
    </div>
  );
  if (!badge) return field;
  return (
    <div data-slot="tile-media-badged" className="relative">
      {field}
      <CornerMark size="xl" placement="corner">
        {badge}
      </CornerMark>
    </div>
  );
}

export interface TileTextProps {
  /** What the entity holds, in a few lines (a note's first blocks): cut off where the field ends. */
  children: React.ReactNode;
  /** Like `TileMedia`'s: a mark saying something of the entity, on the field's corner. */
  badge?: React.ReactNode;
  className?: string;
}

/**
 * A tile's text in place of its picture (a note, a message): the field of a `TileMedia`, as tall
 * (4:3), holding the start of the entity's text, which fades out where the field ends. A tile
 * with a picture shows its `TileMedia` instead, so every tile of a grid keeps one height.
 */
export function TileText({ children, badge, className }: TileTextProps) {
  const field = (
    <div
      data-slot="tile-text"
      className={cn(
        'aspect-4/3 w-full overflow-hidden rounded-md bg-panel/70 px-3 py-2.5 text-xs leading-relaxed mask-b-from-70%',
        // The text is a preview, never a target of its own: the tile opens the entity.
        'pointer-events-none select-none [&_[data-slot=markdown]]:gap-1.5 [&_[data-slot=markdown]]:text-xs',
        className,
      )}
    >
      {children}
    </div>
  );
  if (!badge) return field;
  return (
    <div data-slot="tile-text-badged" className="relative">
      {field}
      <CornerMark size="xl" placement="corner">
        {badge}
      </CornerMark>
    </div>
  );
}

/**
 * The actions of a tile (its "More" button, `icon-xs`), at the end of its name's line, quiet
 * until hovered. The line sits in the target's padding (`p-2`) and its own (`p-1`): the button
 * covers the line's end exactly.
 */
export function TileAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="tile-action"
      className={cn(
        'absolute right-3 bottom-3 flex items-center gap-1 text-muted-foreground transition-opacity',
        'sm:opacity-0 sm:focus-within:opacity-100 sm:group-hover/tile:opacity-100 sm:group-data-[state=open]/tile:opacity-100 sm:has-data-[state=open]:opacity-100',
        className,
      )}
      {...props}
    />
  );
}

export interface TileGridSkeletonProps {
  /** Read by screen readers, e.g. "Loading files". */
  label: string;
  tiles?: number;
}

/** A tile grid while it loads. */
export function TileGridSkeleton({ label, tiles = 8 }: TileGridSkeletonProps) {
  return (
    <TileGrid role="status" aria-label={label}>
      {Array.from({ length: tiles }, (_, index) => `tile-${index}`).map((key) => (
        <li key={key} aria-hidden className="flex flex-col gap-2 p-2">
          <Skeleton className="aspect-4/3 w-full rounded-md" />
          <Skeleton className="h-3.5 w-3/5" />
        </li>
      ))}
    </TileGrid>
  );
}
