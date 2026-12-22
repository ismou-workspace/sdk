import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretRightIcon, IconContext, type IconProps } from '@phosphor-icons/react';
import { Slot as SlotPrimitive } from 'radix-ui';
import type * as React from 'react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { DROP_TARGET_CLASS_NAME, type DropState } from '../components/drag-and-drop.tsx';
import { SectionLabel } from '../components/section-label.tsx';
import { cn } from '../lib/cn.ts';
import { useSlidingIndicator } from '../lib/use-sliding-indicator.ts';
import { useSidebarCollapsed } from './app-frame-context.ts';

/** The text an item shows (its label), without its icon and its badge. */
function shownText(item: Element): string {
  let text = '';
  for (const node of item.childNodes) {
    if (node instanceof HTMLElement && (node.hidden || node.getAttribute('aria-hidden'))) continue;
    text += node.textContent ?? '';
  }
  return text.trim();
}

// Full context values: a provider replaces Phosphor's defaults rather than merging with them.
const REGULAR_ICONS: IconProps = {
  color: 'currentColor',
  size: '1em',
  weight: 'regular',
  mirrored: false,
};
const FILLED_ICONS: IconProps = { ...REGULAR_ICONS, weight: 'fill' };

export interface SidebarNavProps extends React.ComponentProps<'nav'> {
  /** Accessible name of the navigation landmark. Defaults to "Main". */
  label?: string;
}

/** The selected item, which the pill slides to (see `useSlidingIndicator`). */
const SELECTED_ITEM = '[data-slot="sidebar-nav-item"][data-active]';

/**
 * The app's navigation, placed in `AppFrame`'s `navigation` slot. Holds sections or items. The
 * selected item's background is one pill that slides from item to item, as the segmented control's.
 */
export function SidebarNav({ label, className, children, ...props }: SidebarNavProps) {
  const t = useSharedMessages();
  const listRef = useRef<HTMLElement>(null);
  const { box, animate } = useSlidingIndicator(listRef, SELECTED_ITEM);
  return (
    <nav
      ref={listRef}
      data-slot="sidebar-nav"
      // Once measured, the pill draws the selected item's background, instead of the item itself.
      data-indicator={box ? '' : undefined}
      aria-label={label ?? t.ui.sidebarNav.label}
      className={cn('group/sidebar relative flex flex-col gap-5', className)}
      {...props}
    >
      {box && (
        <span
          aria-hidden
          data-slot="sidebar-nav-indicator"
          className={cn(
            'pointer-events-none absolute top-0 left-0 rounded-md bg-panel shadow-xs shadow-foreground/2',
            animate && 'transition-all duration-200 ease-out motion-reduce:transition-none',
          )}
          style={{
            translate: `${box.x}px ${box.y}px`,
            width: box.width,
            height: box.height,
          }}
        />
      )}
      {children}
    </nav>
  );
}

export interface SidebarNavSectionProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** Small uppercase heading above the items. Omit for an unlabelled group. */
  label?: React.ReactNode;
  /** A small control at the end of the heading, e.g. an icon button adding an item. */
  action?: React.ReactNode;
  /**
   * The heading folds the items away: it becomes a button (`aria-expanded`) with a caret turning
   * as the section opens. The `active` item stays in sight while folded. The rail has no
   * heading, so it always shows what the section holds.
   */
  collapsible?: boolean;
  /** Whether a `collapsible` section starts open. Defaults to true. */
  defaultExpanded?: boolean;
}

/** A group of `SidebarNavItem`s, optionally headed by a section label. */
export function SidebarNavSection({
  label,
  action,
  collapsible = false,
  defaultExpanded = true,
  className,
  children,
  ...props
}: SidebarNavSectionProps) {
  // The rail shows the items' icons only: no heading.
  const collapsed = useSidebarCollapsed();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const listId = useId();
  const open = !collapsible || expanded;
  return (
    <div
      data-slot="sidebar-nav-section"
      className={cn(
        'flex flex-col gap-1',
        // A section none of whose items has an icon leaves no gap in the rail.
        collapsed && '[&:not(:has(li))]:hidden',
        className,
      )}
      {...props}
    >
      {label && !collapsed && (
        <div className="flex min-h-6 items-center justify-between gap-2 pb-1 pl-2.5">
          {collapsible ? (
            <button
              type="button"
              data-slot="sidebar-nav-section-toggle"
              aria-expanded={expanded}
              aria-controls={listId}
              onClick={() => setExpanded((value) => !value)}
              className="flex min-w-0 items-center gap-1 rounded-sm text-left outline-none hover:text-foreground focus-ring"
            >
              <SectionLabel asChild>
                <span>{label}</span>
              </SectionLabel>
              <CaretRightIcon
                aria-hidden
                className={cn(
                  'size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none',
                  expanded && 'rotate-90',
                )}
              />
            </button>
          ) : (
            <SectionLabel asChild>
              <span>{label}</span>
            </SectionLabel>
          )}
          {action}
        </div>
      )}
      <ul
        id={collapsible ? listId : undefined}
        data-folded={(!open && !collapsed) || undefined}
        // Folded, only the current item stays: where people are is never out of sight.
        className={cn(
          'flex flex-col gap-0.5',
          'data-folded:[&:not(:has([data-active]))]:hidden data-folded:[&>:not(:has([data-active]))]:hidden',
        )}
      >
        {children}
      </ul>
    </div>
  );
}

export interface SidebarNavItemProps extends React.ComponentProps<'button'> {
  /** Leading icon (a Phosphor icon): drawn regular, and in its `fill` weight while active. */
  icon?: React.ReactNode;
  /** The icon's box: 20px for an icon, 28px for an agent's mascot, which reads better larger. */
  iconSize?: 'default' | 'large';
  /** A different icon while active, when the filled version of `icon` is not the right mark. */
  activeIcon?: React.ReactNode;
  /**
   * The current page: a small primary bar on the left edge, a semibold label, the icon filled,
   * a soft primary tint and `aria-current="page"`.
   */
  active?: boolean;
  /**
   * Trailing content, e.g. a count. It is not part of the item's accessible name: it is read as
   * the item's description ("All contacts", description "2").
   */
  badge?: React.ReactNode;
  /**
   * What the badge means, read instead of it and shown as its tooltip, e.g. "2 contacts".
   * Recommended when the badge is a bare number.
   */
  badgeLabel?: string;
  /**
   * Render the child element (typically the router's `<Link>`) instead of a button. The icon
   * and the badge are added around the child's own content (its label).
   */
  asChild?: boolean;
  /**
   * A small control over the end of the item (e.g. a "More" menu trigger), shown while the item
   * is hovered or focused with the keyboard, or while its menu is open; it takes the badge's place meanwhile.
   * Always shown on devices that can't hover.
   */
  action?: React.ReactNode;
  /**
   * The item is a drop target (`useDropTarget`): outlined while an item it accepts is dragged,
   * tinted while that item is over it. Pass the hook's `ref` as the item's `ref`.
   */
  dropState?: DropState;
  /**
   * Its depth in a tree of items (folders under a place): each level indents it one step.
   * Items of a tree are siblings in the section's list, in the tree's order.
   */
  level?: number;
  /**
   * The item holds other items, shown under it while `expanded`: hovering it swaps its icon for
   * a caret that toggles them (also shown on keyboard focus). Leave it out for a leaf.
   */
  onExpandedChange?: (expanded: boolean) => void;
  expanded?: boolean;
  /** Accessible name of the caret, e.g. "Show the folders of Projects". */
  expandLabel?: string;
}

/** Indentation of each tree level, on the spacing scale: the icon moves one step per level. */
const LEVEL_PADDING = ['pl-2.5', 'pl-6.5', 'pl-10.5', 'pl-14.5', 'pl-18.5', 'pl-22.5'] as const;
/** Where the caret sits on each level: over the icon. */
const LEVEL_TOGGLE_OFFSET = [
  'left-2',
  'left-6',
  'left-10',
  'left-14',
  'left-18',
  'left-22',
] as const;

/**
 * One navigation entry. The label is the children (or, with `asChild`, the link's children):
 * `<SidebarNavItem asChild icon={<UsersIcon />} active><Link to="/">Contacts</Link></SidebarNavItem>`.
 */
export function SidebarNavItem({
  icon,
  iconSize = 'default',
  activeIcon,
  active = false,
  badge,
  badgeLabel,
  asChild = false,
  action,
  dropState,
  level = 0,
  onExpandedChange,
  expanded = false,
  expandLabel,
  className,
  children,
  ...props
}: SidebarNavItemProps) {
  const Comp = asChild ? SlotPrimitive.Slot : 'button';
  const badgeId = useId();
  const collapsed = useSidebarCollapsed();
  const rowRef = useRef<HTMLLIElement>(null);
  // In the rail the label is out of sight: the item's tooltip names it.
  const [railTitle, setRailTitle] = useState<string>();
  useLayoutEffect(() => {
    const item = rowRef.current?.querySelector('[data-slot="sidebar-nav-item"]');
    setRailTitle(collapsed && item ? shownText(item) || undefined : undefined);
  });
  const hasBadge = badge != null;
  const depth = Math.min(level, LEVEL_PADDING.length - 1);
  const expandable = onExpandedChange !== undefined && !collapsed;
  // The rail holds the top level's icons only: an item's children, and an item without an icon
  // (a conversation, a note's title), wait for the sidebar to unfold.
  if (collapsed && (level > 0 || !icon)) return null;
  return (
    <li ref={rowRef} title={railTitle} className="group/nav-row relative">
      <Comp
        data-slot="sidebar-nav-item"
        data-active={active || undefined}
        data-drop={dropState}
        aria-current={active ? 'page' : undefined}
        aria-describedby={hasBadge ? badgeId : undefined}
        {...(asChild ? {} : { type: 'button' as const })}
        className={cn(
          'group/nav-item flex h-10 w-full min-w-0 items-center gap-3 whitespace-nowrap rounded-md pr-3 text-left text-base text-sidebar-foreground outline-none transition-colors',
          LEVEL_PADDING[depth],
          'hover:bg-panel/60 hover:text-foreground',
          'focus-ring',
          // The current item is a white pill lifted off the canvas, its icon in the primary; the
          // pill of its `SidebarNav` draws it instead once measured.
          'data-[active]:bg-panel data-[active]:font-medium data-[active]:text-foreground data-[active]:shadow-xs data-[active]:shadow-foreground/2 data-[active]:hover:bg-panel',
          'group-data-indicator/sidebar:data-[active]:bg-transparent group-data-indicator/sidebar:data-[active]:shadow-none group-data-indicator/sidebar:data-[active]:hover:bg-transparent',
          DROP_TARGET_CLASS_NAME,
          "[&_svg:not([class*='size-'])]:size-5 [&_svg]:shrink-0",
          // The rail: a 40px square, its icon centred in it, the label pushed past its edge and cut
          // off (it stays the item's accessible name). The padding centres the icon: 10px for a 20px
          // icon, 6px for a 28px one.
          collapsed &&
            cn(
              'mx-auto size-10 justify-start overflow-hidden pr-0',
              iconSize === 'large' ? 'pl-1.5' : 'pl-2.5',
            ),
          className,
        )}
        {...props}
      >
        {icon && (
          <span
            aria-hidden
            className={cn(
              // A box of the icon's size, its content (an icon, an agent's mascot) centred in it.
              'flex shrink-0 items-center justify-center text-muted-foreground transition-colors group-hover/nav-item:text-foreground',
              iconSize === 'large' ? 'size-7' : 'size-5',
              active && 'text-primary group-hover/nav-item:text-primary',
              // The caret takes the icon's place while the row is hovered or focused with the keyboard.
              expandable &&
                'group-has-focus-visible/nav-row:invisible group-hover/nav-row:invisible [@media(hover:none)]:invisible',
            )}
          >
            {/* Phosphor draws a real filled version of each icon: the active one uses it. */}
            <IconContext.Provider value={active ? FILLED_ICONS : REGULAR_ICONS}>
              {active && activeIcon ? activeIcon : icon}
            </IconContext.Provider>
          </span>
        )}
        <SlotPrimitive.Slottable>{children}</SlotPrimitive.Slottable>
        {hasBadge && !collapsed && (
          // Hidden from the name; `aria-describedby` still reads it (or its label).
          <span
            aria-hidden
            title={badgeLabel}
            className={cn(
              'ml-auto text-muted-foreground text-xs tabular-nums',
              action &&
                'group-has-focus-visible/nav-row:invisible group-hover/nav-row:invisible group-has-[[data-state=open]]/nav-row:invisible [@media(hover:none)]:invisible',
            )}
          >
            {badge}
          </span>
        )}
        {hasBadge && (
          <span id={badgeId} hidden>
            {badgeLabel ?? badge}
          </span>
        )}
      </Comp>
      {expandable && (
        <button
          type="button"
          data-slot="sidebar-nav-item-toggle"
          aria-label={expandLabel}
          aria-expanded={expanded}
          title={expandLabel}
          onClick={() => onExpandedChange(!expanded)}
          className={cn(
            'absolute top-2.5 flex size-5 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-ring',
            // Shown with the row's hover or keyboard focus, at once: it swaps places with the icon.
            'opacity-0 group-has-focus-visible/nav-row:opacity-100 group-hover/nav-row:opacity-100 [@media(hover:none)]:opacity-100',
            LEVEL_TOGGLE_OFFSET[depth],
          )}
        >
          <CaretRightIcon
            aria-hidden
            className={cn('size-3.5 transition-transform', expanded && 'rotate-90')}
          />
        </button>
      )}
      {action && !collapsed && (
        <div
          data-slot="sidebar-nav-item-action"
          className="absolute inset-y-0 right-1 flex items-center opacity-0 has-focus-visible:opacity-100 group-hover/nav-row:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100"
        >
          {action}
        </div>
      )}
    </li>
  );
}

export interface SidebarNavNoteProps extends React.ComponentProps<'li'> {
  /** A small icon before the text, e.g. a lock. */
  icon?: React.ReactNode;
  /** Render the child element (a `p`, outside a section) with the note's look. */
  asChild?: boolean;
}

/** A quiet line of the sidebar: why a section is empty, or a notice under the navigation. */
export function SidebarNavNote({
  icon,
  asChild = false,
  className,
  children,
  ...props
}: SidebarNavNoteProps) {
  const Comp = asChild ? SlotPrimitive.Slot : 'li';
  // A sentence has no place in the rail of icons.
  if (useSidebarCollapsed()) return null;
  return (
    <Comp
      data-slot="sidebar-nav-note"
      className={cn(
        'flex items-center gap-2 px-2.5 py-1 text-muted-foreground text-xs [&_svg]:size-3.5 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    >
      {icon}
      <SlotPrimitive.Slottable>{children}</SlotPrimitive.Slottable>
    </Comp>
  );
}
