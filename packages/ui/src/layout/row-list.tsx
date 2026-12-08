import { Slot as SlotPrimitive } from 'radix-ui';
import type * as React from 'react';
import { Checkbox } from '../components/checkbox.tsx';
import { DROP_TARGET_CLASS_NAME, type DropState } from '../components/drag-and-drop.tsx';
import { Skeleton } from '../components/skeleton.tsx';
import { cn } from '../lib/cn.ts';

/**
 * The list of entities, the same in every app (accounts, apps, events, contacts): one rounded row
 * per entity, sitting on the panel itself (no box, no lines). It bleeds into the gutter by the
 * rows' own padding, so a row's tint frames it while its text stays aligned with the page.
 */
export function RowList({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul data-slot="row-list" className={cn('-mx-3 flex flex-col gap-px', className)} {...props} />
  );
}

export type RowListProps = React.ComponentProps<'ul'>;

export interface RowListItemProps extends React.ComponentProps<'li'> {
  /** The entity open beside the list, or one of the entities picked for a common action. */
  selected?: boolean;
  /**
   * The row is a drop target (`useDropTarget`), e.g. a folder: outlined while an item it accepts
   * is dragged, tinted while that item is over it. Pass the hook's `ref` as the row's `ref`.
   */
  dropState?: DropState;
  /** The entity is on its way elsewhere (cut, waiting to be pasted): faded. */
  dimmed?: boolean;
  /**
   * The entity was already seen (an email read): its content — picture, texts, meta — shows at
   * 75%, never its tint, outline nor actions.
   */
  read?: boolean;
}

/**
 * One row, the same in every list: its content — a `RowColumns` (a row of information) or a
 * `RowTarget` (a row that opens something) — then its `RowAction`, side by side; maybe a
 * `RowSubline` under the target. Tinted on hover and while its `EntityMenu` is open (wrap the
 * item in the menu).
 */
export function RowListItem({
  selected = false,
  dropState,
  dimmed = false,
  read = false,
  className,
  ...props
}: RowListItemProps) {
  return (
    <li
      data-slot="row-list-item"
      data-selected={selected || undefined}
      data-read={read || undefined}
      data-drop={dropState}
      className={cn(
        'group/row flex min-w-0 items-center transition-colors hover:bg-muted/60 data-[state=open]:bg-muted/60',
        // With a `RowSubline`: a grid, its lead, target and actions on the first line, the
        // subline under the target.
        'has-[>[data-slot=row-subline]]:grid has-[>[data-slot=row-subline]]:grid-cols-[auto_minmax(0,1fr)_auto] has-[>[data-slot=row-subline]]:items-start',
        'rounded-lg data-selected:bg-primary-soft data-selected:ring-1 data-selected:ring-primary/20 data-selected:ring-inset',
        DROP_TARGET_CLASS_NAME,
        dimmed && 'opacity-50',
        className,
      )}
      {...props}
    />
  );
}

/** The content of a row of information: columns side by side, stacked on small screens. */
export function RowColumns({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="row-columns"
      className={cn(
        'flex min-w-0 flex-1 flex-col gap-3 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-6',
        className,
      )}
      {...props}
    />
  );
}

export interface RowCellProps extends React.ComponentProps<'div'> {
  /**
   * - `identity`: who or what the row is; one width on every row, so the next columns line up.
   * - `fill`: takes the rest of the row.
   * - `content`: as wide as what it holds (badges, a button), after the `fill` cells.
   */
  size?: 'identity' | 'fill' | 'content';
}

/** A column of a `RowColumns`. */
export function RowCell({ size = 'fill', className, ...props }: RowCellProps) {
  return (
    <div
      data-slot="row-cell"
      className={cn(
        'min-w-0',
        size === 'identity' && 'sm:w-72 sm:shrink-0',
        size === 'fill' && 'flex flex-1 flex-col gap-2',
        size === 'content' && 'flex shrink-0 flex-col items-start gap-2',
        className,
      )}
      {...props}
    />
  );
}

export interface RowTargetProps extends React.ComponentProps<'button'> {
  /** Render the child element (a router `<Link>`, a `<button>`) as the whole row. */
  asChild?: boolean;
}

/** A row that opens something: the row's content is the link or the button. */
export function RowTarget({ asChild = false, className, ...props }: RowTargetProps) {
  const Comp = asChild ? SlotPrimitive.Slot : 'button';
  return (
    <Comp
      data-slot="row-target"
      {...(asChild ? {} : { type: 'button' as const })}
      className={cn(
        'flex min-w-0 flex-1 items-center gap-3.5 px-3 py-2.5 text-left text-sm outline-none focus-ring',
        // With a `RowSubline`: the first line of the row's grid, the subline right under it.
        'group-has-[>[data-slot=row-subline]]/row:col-start-2 group-has-[>[data-slot=row-subline]]/row:pb-2',
        // Being dragged (`useDragSource`): the row stays in place, faded.
        'rounded-lg transition-opacity data-dragging:opacity-40',
        // A row already seen (`RowListItem` `read`): its content quieter.
        'group-data-read/row:not-data-dragging:opacity-75',
        className,
      )}
      {...props}
    />
  );
}

export interface RowSelectProps {
  /** Accessible name, e.g. "Select report.pdf". */
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Some rows of the list are picked: every checkbox shows. */
  selecting?: boolean;
}

/**
 * Picks the row for a common action (move, delete...), before its content. It takes no room
 * until rows are picked (a click, Ctrl/⌘ or Shift, a band, Space): then it shows on every row.
 * Devices that can't hover always show it.
 */
export function RowSelect({ label, checked, onCheckedChange, selecting = false }: RowSelectProps) {
  return (
    <div
      data-slot="row-select"
      data-selecting={selecting || checked || undefined}
      className="flex shrink-0 items-center pl-3 sm:hidden sm:data-selecting:flex"
    >
      <Checkbox
        aria-label={label}
        checked={checked}
        onCheckedChange={(state) => onCheckedChange(state === true)}
      />
    </div>
  );
}

/**
 * What comes before a row's `RowTarget` and acts by itself, outside its link: the picture picking
 * the row (a `LetterMark` with `onCheckedChange`). As far from the target's text as an
 * `Identity`'s picture from its name; faded with the content of a `read` row.
 */
export function RowLead({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="row-lead"
      className={cn(
        'flex shrink-0 items-center py-2.5 pr-0.5 pl-3 transition-opacity group-data-read/row:opacity-75',
        className,
      )}
      {...props}
    />
  );
}

export interface RowMetaProps extends React.ComponentProps<'span'> {
  /** What is new to the reader (an unread email's time): semibold. */
  strong?: boolean;
}

/** A short value at the end of a `RowTarget`, e.g. a phone number. */
export function RowMeta({ strong = false, className, ...props }: RowMetaProps) {
  return (
    <span
      data-slot="row-meta"
      className={cn(
        'ml-auto shrink-0 text-muted-foreground text-xs tabular-nums',
        strong && 'font-semibold',
        className,
      )}
      {...props}
    />
  );
}

/**
 * A second line of a row, after its `RowTarget` in the `RowListItem`, as wide as the target's
 * text (an email's attachments: `AttachmentChip`s of size `sm`). The row's picture and actions
 * stay beside its first line. Outside the target's link, what it holds may act by itself: a chip
 * with an `href` downloads its file.
 */
export function RowSubline({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="row-subline"
      className={cn(
        'col-start-2 row-start-2 flex min-w-0 items-center gap-1.5 overflow-hidden px-3 pb-2.5',
        // A row already seen (`RowListItem` `read`): quieter, as its target.
        'transition-opacity group-data-read/row:opacity-75',
        className,
      )}
      {...props}
    />
  );
}

export interface RowListGroupProps {
  /** Id of the heading, naming the group. */
  headingId: string;
  label: React.ReactNode;
  /** How many rows the group holds, beside its label. */
  count?: number;
  /** The group's `RowList`. */
  children: React.ReactNode;
}

/** A group of a long list (a letter, a company): its heading sticks while the group scrolls by. */
export function RowListGroup({ headingId, label, count, children }: RowListGroupProps) {
  return (
    <section data-slot="row-list-group" aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="sticky top-0 z-10 flex items-baseline gap-2 bg-panel/95 py-1.5 font-medium text-muted-foreground text-xs backdrop-blur-sm"
      >
        <span className="text-foreground/80">{label}</span>
        {count !== undefined && <span className="tabular-nums">{count}</span>}
      </h3>
      {children}
    </section>
  );
}

/**
 * The actions at the end of a row, beside its content (never inside its link or button): they
 * show when the row is hovered or focused, or its menu is open (always on small screens). Hidden,
 * they keep their room, so the row's columns never move, and stay out of the tab order: focusing
 * the row shows them, next in it.
 */
export function RowAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="row-action"
      className={cn(
        'flex shrink-0 items-center gap-1 pr-2 text-muted-foreground',
        // A row with a `RowSubline`: beside its first line.
        'group-has-[>[data-slot=row-subline]]/row:col-start-3 group-has-[>[data-slot=row-subline]]/row:row-start-1 group-has-[>[data-slot=row-subline]]/row:self-start group-has-[>[data-slot=row-subline]]/row:pt-3.5',
        'transition-[opacity,visibility] sm:invisible sm:opacity-0',
        'sm:group-focus-within/row:visible sm:group-hover/row:visible sm:group-data-[state=open]/row:visible sm:group-has-data-[state=open]/row:visible',
        'sm:group-focus-within/row:opacity-100 sm:group-hover/row:opacity-100 sm:group-data-[state=open]/row:opacity-100 sm:group-has-data-[state=open]/row:opacity-100',
        className,
      )}
      {...props}
    />
  );
}

export interface RowListSkeletonProps {
  /** Read by screen readers, e.g. "Loading users". */
  label: string;
  rows?: number;
  /** The shape of each row's picture: a person, or an app. */
  media?: 'circle' | 'square';
  /** Badges after the identity, as in rows listing permissions. */
  badges?: number;
}

/** A row list while it loads. */
export function RowListSkeleton({
  label,
  rows = 4,
  media = 'circle',
  badges = 0,
}: RowListSkeletonProps) {
  const keys = Array.from({ length: rows }, (_, index) => `row-${index}`);
  const identity = (
    <div className="flex min-w-0 flex-1 items-center gap-3.5">
      <Skeleton
        className={cn('size-10 shrink-0', media === 'circle' ? 'rounded-full' : 'rounded-mark')}
      />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>
  );
  return (
    <RowList role="status" aria-label={label}>
      {keys.map((key) => (
        <RowListItem key={key} aria-hidden className="hover:bg-transparent">
          {badges > 0 ? (
            <RowColumns>
              <RowCell size="identity">{identity}</RowCell>
              <RowCell className="flex-row gap-1.5">
                {Array.from({ length: badges }, (_, index) => (
                  <Skeleton key={`${key}-badge-${index}`} className="h-5 w-24 rounded-full" />
                ))}
              </RowCell>
            </RowColumns>
          ) : (
            <div className="flex-1 px-3 py-2.5">{identity}</div>
          )}
        </RowListItem>
      ))}
    </RowList>
  );
}
