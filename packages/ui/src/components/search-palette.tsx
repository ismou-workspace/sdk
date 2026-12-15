import { useSharedMessages } from '@ismou-workspace/translations/react';
import {
  CaretRightIcon,
  DotsThreeVerticalIcon,
  MagnifyingGlassIcon,
  XIcon,
} from '@phosphor-icons/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import * as React from 'react';
import type { PaletteColor } from '../brand/app-brands.ts';
import { useSidebarCollapsed } from '../layout/app-frame-context.ts';
import { cn } from '../lib/cn.ts';
import { isModShortcut, modShortcutAria } from '../lib/keyboard.ts';
import { Button } from './button.tsx';
import { DialogOverlay } from './dialog.tsx';
import { EntityMenu, type EntityMenuAction } from './entity-menu.tsx';
import { Identity } from './identity.tsx';
import { SectionLabel } from './section-label.tsx';
import { ShortcutHint } from './shortcut-hint.tsx';
import { Spinner } from './spinner.tsx';

/** One thing found: picking it opens it. */
export interface SearchPaletteItem {
  id: string;
  /** Its name. The words searched are marked in it. */
  title: string;
  /** Its picture, 40px: an `EntityAvatar`, a `FileTypeIcon`, an `AppLogo`, or an `IconMark`. */
  media?: React.ReactNode;
  /** Beside the name: a `Badge` (a state, "Shared"). */
  badge?: React.ReactNode;
  /** The quiet line under the name, its parts joined by dots. Texts mark the words searched too. */
  details?: readonly React.ReactNode[];
  /** Opens it (navigates). The palette closes after. */
  onSelect: () => void;
  /**
   * What may be done with it, in a menu on its row (the `EntityMenu` of the entity): a right-click
   * on the row, the search bar's "more" button, or the context-menu key (Shift F10) while it is the
   * highlighted result. Choosing an action leaves the palette open.
   */
  actions?: readonly EntityMenuAction[];
}

/** The things of one kind (Folders, Files), under its heading. */
export interface SearchPaletteGroup {
  id: string;
  label: string;
  items: readonly SearchPaletteItem[];
}

/** A chip above the results narrowing them to one kind. */
export interface SearchPaletteFilter {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** How many results it holds: none disables the chip. */
  count?: number;
}

export interface SearchPaletteProps {
  query: string;
  onQueryChange: (query: string) => void;
  /** The trigger's text and the input's placeholder ("Search in Drive"). Defaults to "Search". */
  placeholder?: string;
  /**
   * What to show: the results of the query; with no query, what people likely look for (the
   * recent items, the next events), under their own headings.
   */
  groups: readonly SearchPaletteGroup[];
  /** The kinds results may be narrowed to, shown above them while there is a query. */
  filters?: readonly SearchPaletteFilter[];
  /** The kind the results are narrowed to; none for all. */
  filter?: string;
  onFilterChange?: (filter: string | undefined) => void;
  /** The results are being searched (the ones shown are the last search's). */
  loading?: boolean;
  /** The search failed. */
  failed?: boolean;
  /**
   * The app's page listing every result of the query (Drive's search, Calendar's agenda): the
   * last line of the results.
   */
  onSeeAll?: (query: string) => void;
  /** Opens the palette on ⌘K (macOS) / Ctrl K anywhere on the page, and shows the hint. Defaults to true. */
  shortcut?: boolean;
  /** Told when the palette opens and closes. */
  onOpenChange?: (open: boolean) => void;
  /** The app's colour, which the palette takes (it is drawn apart from the page). */
  primary?: PaletteColor;
}

/** A text compared the way people type it: lower case, without accents. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * The parts of `text` holding one of the query's words, compared without case nor accents:
 * `[start, end)` ranges of `text`, in order, merged when they touch.
 */
export function matchRanges(text: string, query: string): Array<[number, number]> {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  // The folded text, and for each of its characters the index of the one it came from.
  let folded = '';
  const origin: number[] = [];
  let index = 0;
  for (const character of text) {
    const part = fold(character);
    for (let i = 0; i < part.length; i++) origin.push(index);
    folded += part;
    index += character.length;
  }
  origin.push(text.length);
  const ranges: Array<[number, number]> = [];
  for (const word of words) {
    let from = folded.indexOf(word);
    while (from !== -1) {
      const end = from + word.length;
      ranges.push([origin[from] ?? 0, origin[end] ?? text.length]);
      from = folded.indexOf(word, end);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const range of ranges) {
    const last = merged.at(-1);
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }
  return merged;
}

/** `text` with the query's words marked. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const ranges = matchRanges(text, query);
  if (ranges.length === 0) return text;
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    if (start > at) parts.push(text.slice(at, start));
    parts.push(
      <mark key={start} className="rounded-sm bg-primary-soft text-foreground">
        {text.slice(start, end)}
      </mark>,
    );
    at = end;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}

/** The menu of a result's actions: named after the result, as its entity's menu is. */
interface ResultMenu {
  label: string;
  actions: readonly EntityMenuAction[];
}

/** An option of the list: a result, or the line opening every result. */
interface PaletteOption {
  id: string;
  onSelect: () => void;
  menu?: ResultMenu;
}

function FilterChip({
  pressed,
  disabled,
  icon,
  label,
  count,
  onClick,
}: {
  pressed: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-slot="search-palette-filter"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-sm outline-none transition-colors focus-ring',
        "[&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
        'hover:bg-accent disabled:pointer-events-none disabled:opacity-50',
        // What is chosen is the primary's tint, as the sidebar's current item and a selected row.
        'aria-pressed:border-transparent aria-pressed:bg-primary-soft aria-pressed:font-medium',
      )}
    >
      {icon && (
        <span aria-hidden className="flex text-muted-foreground">
          {icon}
        </span>
      )}
      {label}
      {count !== undefined && (
        <span className="text-muted-foreground text-xs tabular-nums">{count}</span>
      )}
    </button>
  );
}

interface OptionRowProps {
  id: string;
  active: boolean;
  onActivate: () => void;
  onSelect: () => void;
  children: React.ReactNode;
}

function OptionRow({ id, active, onActivate, onSelect, children }: OptionRowProps) {
  return (
    // The input keeps the focus: rows are options it points at (`aria-activedescendant`).
    // biome-ignore lint/a11y/useFocusableInteractive: an option of a combobox, chosen from its input.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the input's arrow keys and Enter choose it.
    <div
      id={id}
      role="option"
      aria-selected={active}
      data-slot="search-palette-option"
      data-active={active || undefined}
      onPointerMove={onActivate}
      onPointerDown={(event) => event.preventDefault()}
      onClick={onSelect}
      className="group/option flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors data-[active]:bg-accent"
    >
      <div className="min-w-0 flex-1">{children}</div>
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 transition-opacity group-data-[active]/option:opacity-100"
      >
        <CaretRightIcon weight="bold" className="size-4" />
      </span>
    </div>
  );
}

/**
 * A result, its actions in a menu on its row: a right-click opens it, and so does the palette's
 * keyboard route (see `SearchPalette`). The listbox owns only options and groups, so no button
 * goes in it: the menu wraps the option, and its button stands in the search bar.
 */
function ResultRow({ menu, ...option }: OptionRowProps & { menu?: ResultMenu }) {
  const row = <OptionRow {...option} />;
  if (!menu) return row;
  return (
    <EntityMenu label={menu.label} actions={menu.actions}>
      <div>{row}</div>
    </EntityMenu>
  );
}

/**
 * Search across an app, from its sidebar: an input-looking button (⌘K / Ctrl K) opening a
 * palette over the page. Its search bar on top; under it, chips narrowing the results to one
 * kind (with their counts), then the results grouped by kind, the words searched marked in
 * them. Arrow keys move through the results, Enter opens one, Escape clears the search, then
 * closes. With no query, it shows what people likely look for (the recent items).
 * The app owns the query and the results; the palette clears them when it closes.
 */
export function SearchPalette({
  query,
  onQueryChange,
  placeholder: placeholderProp,
  groups,
  filters,
  filter,
  onFilterChange,
  loading = false,
  failed = false,
  onSeeAll,
  shortcut = true,
  onOpenChange,
  primary,
}: SearchPaletteProps) {
  const t = useSharedMessages();
  const m = t.ui.searchPalette;
  const placeholder = placeholderProp ?? m.search;
  const collapsed = useSidebarCollapsed();
  const [open, setOpenState] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const listId = React.useId();
  const list = React.useRef<HTMLDivElement>(null);
  const trimmed = query.trim();

  const setOpen = React.useCallback(
    (next: boolean) => {
      setOpenState(next);
      onOpenChange?.(next);
      if (!next) {
        onQueryChange('');
        onFilterChange?.(undefined);
      }
    },
    [onOpenChange, onQueryChange, onFilterChange],
  );

  React.useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isModShortcut(event, 'k')) return;
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcut, setOpen]);

  const shownGroups = groups.filter((group) => group.items.length > 0);
  const menuOf = (item: SearchPaletteItem): ResultMenu | undefined =>
    item.actions?.length
      ? { label: t.common.actionsFor(item.title), actions: item.actions }
      : undefined;
  const options: PaletteOption[] = shownGroups.flatMap((group) =>
    group.items.map((item) => ({
      id: `${group.id}:${item.id}`,
      onSelect: item.onSelect,
      menu: menuOf(item),
    })),
  );
  if (onSeeAll && trimmed && shownGroups.length > 0)
    options.push({ id: 'see-all', onSelect: () => onSeeAll(trimmed) });
  const optionKey = options.map((option) => option.id).join('\n');

  // A new list starts from its first option.
  React.useEffect(() => setActiveIndex(0), [optionKey]);

  const active = Math.min(activeIndex, options.length - 1);
  const optionId = (index: number) => `${listId}-${index}`;

  React.useEffect(() => {
    if (active < 0) return;
    const element = list.current?.querySelector(`[id="${CSS.escape(optionId(active))}"]`);
    element?.scrollIntoView?.({ block: 'nearest' });
  });

  const choose = (option: PaletteOption | undefined) => {
    if (!option) return;
    setOpen(false);
    option.onSelect();
  };

  const activeMenu = options[active]?.menu;
  // The actions of the active result open as a right-click on its row would: the input keeps the
  // focus, so the menu is opened from the palette, on the row the arrow keys point at.
  const openActiveMenu = () => {
    const element = list.current?.querySelector<HTMLElement>(
      `[id="${CSS.escape(optionId(active))}"]`,
    );
    if (!element) return;
    const { left, bottom } = element.getBoundingClientRect();
    element.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: left,
        clientY: bottom + 4,
      }),
    );
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (options.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((active + step + options.length) % options.length);
    } else if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      choose(options[active]);
    } else if (
      activeMenu &&
      (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))
    ) {
      event.preventDefault();
      openActiveMenu();
    }
  };

  const showFilters = Boolean(trimmed && filters && filters.length > 1 && onFilterChange);
  const showsSomething = showFilters || options.length > 0 || Boolean(trimmed) || failed;
  let index = -1;
  const row = (option: PaletteOption, content: React.ReactNode) => {
    index += 1;
    const at = index;
    return (
      <ResultRow
        key={option.id}
        id={optionId(at)}
        active={at === active}
        onActivate={() => at !== active && setActiveIndex(at)}
        onSelect={() => choose(option)}
        menu={option.menu}
      >
        {content}
      </ResultRow>
    );
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          type="button"
          data-slot="search-palette-trigger"
          aria-keyshortcuts={shortcut ? modShortcutAria('k') : undefined}
          aria-label={collapsed ? placeholder : undefined}
          title={collapsed ? placeholder : undefined}
          className={cn(
            'flex h-9 w-full min-w-0 items-center gap-2 rounded-md bg-panel px-3 text-left text-muted-foreground text-sm shadow-xs shadow-foreground/2 outline-none transition-colors hover:text-foreground focus-ring',
            // The collapsed sidebar's rail: the magnifier alone.
            collapsed && "size-10 justify-center px-0 [&_svg:not([class*='size-'])]:size-5",
          )}
        >
          <MagnifyingGlassIcon aria-hidden className="size-4 shrink-0" />
          {!collapsed && <span className="min-w-0 flex-1 truncate">{placeholder}</span>}
          {shortcut && !collapsed && <ShortcutHint letter="k" />}
        </button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogOverlay />
        <DialogPrimitive.Content
          data-slot="search-palette"
          data-primary={primary}
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => {
            // Escape clears the search first, then closes.
            if (query) {
              event.preventDefault();
              onQueryChange('');
            }
          }}
          className={cn(
            // Spans the screen's height so the results can grow, but only its two cards take
            // clicks: a click beside them falls on the overlay, which closes the palette.
            'pointer-events-none fixed inset-x-0 top-0 bottom-0 z-50 mx-auto flex w-full max-w-2xl flex-col gap-2 px-4 py-4 outline-none sm:py-20',
            'motion-safe:data-[state=open]:animate-menu-in motion-safe:data-[state=closed]:animate-menu-out',
          )}
        >
          <DialogPrimitive.Title className="sr-only">{placeholder}</DialogPrimitive.Title>
          <div className="pointer-events-auto flex h-16 shrink-0 items-center gap-3 rounded-2xl bg-popover pr-3 pl-5 text-popover-foreground shadow-lg shadow-foreground/5">
            {loading ? (
              <Spinner aria-label={m.searching} className="size-5" />
            ) : (
              <MagnifyingGlassIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            )}
            <input
              type="text"
              role="combobox"
              aria-label={placeholder}
              aria-expanded={options.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? optionId(active) : undefined}
              autoComplete="off"
              spellCheck={false}
              value={query}
              placeholder={placeholder}
              onChange={(event) => onQueryChange(event.target.value)}
              onKeyDown={onKeyDown}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            {activeMenu && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={activeMenu.label}
                title={t.common.moreActions}
                aria-haspopup="menu"
                // Pressing it keeps the focus in the search, as the rows do.
                onPointerDown={(event) => event.preventDefault()}
                onClick={openActiveMenu}
                className="text-muted-foreground"
              >
                <DotsThreeVerticalIcon />
              </Button>
            )}
            {query && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m.clear}
                onClick={() => onQueryChange('')}
                className="text-muted-foreground"
              >
                <XIcon />
              </Button>
            )}
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon-sm" aria-label={m.close}>
                <kbd className="font-medium font-sans text-muted-foreground text-xs">Esc</kbd>
              </Button>
            </DialogPrimitive.Close>
          </div>

          {showsSomething && (
            <div
              data-slot="search-palette-results"
              className="pointer-events-auto flex min-h-0 flex-col rounded-2xl bg-popover text-popover-foreground shadow-lg shadow-foreground/5"
            >
              {showFilters && filters && onFilterChange && (
                // biome-ignore lint/a11y/useSemanticElements: a group of toggle buttons.
                <div
                  role="group"
                  aria-label={m.filters}
                  className="flex shrink-0 gap-2 overflow-x-auto px-4 pt-4 pb-2"
                >
                  <FilterChip
                    pressed={filter === undefined}
                    label={m.all}
                    onClick={() => onFilterChange(undefined)}
                  />
                  {filters.map((chip) => (
                    <FilterChip
                      key={chip.id}
                      pressed={filter === chip.id}
                      disabled={chip.count === 0 && filter !== chip.id}
                      icon={chip.icon}
                      label={chip.label}
                      count={chip.count}
                      onClick={() => onFilterChange(filter === chip.id ? undefined : chip.id)}
                    />
                  ))}
                </div>
              )}
              <div
                ref={list}
                id={listId}
                role="listbox"
                aria-label={m.results}
                className="flex min-h-0 flex-col gap-3 overflow-y-auto p-2"
              >
                {shownGroups.map((group) => (
                  // biome-ignore lint/a11y/useSemanticElements: a group of options of a listbox.
                  <div
                    key={group.id}
                    role="group"
                    aria-label={group.label}
                    className="flex flex-col gap-0.5"
                  >
                    <SectionLabel aria-hidden className="px-3 pt-2 pb-1">
                      {group.label}
                    </SectionLabel>
                    {group.items.map((item) =>
                      row(
                        {
                          id: `${group.id}:${item.id}`,
                          onSelect: item.onSelect,
                          menu: menuOf(item),
                        },
                        <Identity
                          media={item.media}
                          title={<Highlighted text={item.title} query={trimmed} />}
                          badge={item.badge}
                          description={
                            item.details && item.details.length > 0
                              ? item.details.map((detail, at) => (
                                  <React.Fragment key={at}>
                                    {at > 0 && ' · '}
                                    {typeof detail === 'string' ? (
                                      <Highlighted text={detail} query={trimmed} />
                                    ) : (
                                      detail
                                    )}
                                  </React.Fragment>
                                ))
                              : undefined
                          }
                        />,
                      ),
                    )}
                  </div>
                ))}
                {trimmed &&
                  onSeeAll &&
                  shownGroups.length > 0 &&
                  row(
                    { id: 'see-all', onSelect: () => onSeeAll(trimmed) },
                    <Identity
                      media={
                        <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <MagnifyingGlassIcon className="size-4" />
                        </span>
                      }
                      title={m.seeAll(trimmed)}
                    />,
                  )}
                {failed ? (
                  <p className="px-3 py-6 text-center text-muted-foreground text-sm">{m.failed}</p>
                ) : (
                  trimmed &&
                  shownGroups.length === 0 &&
                  !loading && (
                    <p className="px-3 py-6 text-center text-muted-foreground text-sm">
                      {m.noResults(trimmed)}
                    </p>
                  )
                )}
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
