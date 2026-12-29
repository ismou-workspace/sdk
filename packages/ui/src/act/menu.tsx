import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretRightIcon, CheckIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { ContextMenu as Context, DropdownMenu as Dropdown } from 'radix-ui';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { usePortalContainer } from '../lib/portal.ts';
import type { MenuItem } from '../lib/types.ts';
import { Dot } from '../show/dot.tsx';
import { Media, type MediaProps } from '../show/media.tsx';

type Entry = Exclude<MenuItem, 'line' | { heading: string }>;

const surface =
  'z-menu max-h-[var(--radix-popper-available-height)] min-w-60 max-w-80 animate-rise overflow-y-auto rounded-box bg-white p-2 shadow-float [scrollbar-width:thin] phone:max-h-[calc(100dvh-16px)] phone:w-full phone:max-w-none phone:[box-shadow:var(--shadow-front),0_0_0_100vmax_var(--color-backdrop)]';

const row =
  'flex min-h-11 w-full cursor-pointer select-none items-center gap-3 rounded-inner pr-4 pl-3 outline-none data-highlighted:bg-veil data-disabled:cursor-default data-disabled:opacity-[0.38] phone:min-h-14';

const danger = 'text-coral-ink data-highlighted:bg-coral-soft';

const words = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function RowContent({ item }: { item: Entry }) {
  const Drawing = item.icon;
  return (
    <>
      {item.dot ? (
        <span className="grid size-5 shrink-0 place-items-center">
          <Dot tint={item.dot} />
        </span>
      ) : item.media ? (
        <Media {...item.media} size={24} className="-mx-0.5" />
      ) : (
        Drawing && (
          <Drawing
            aria-hidden
            weight={item.checked ? 'fill' : 'regular'}
            className="size-5 shrink-0"
          />
        )
      )}
      <span className={cn('min-w-0 flex-1', (item.hint || item.disabled) && 'py-2')}>
        {item.label}
        {(item.disabled ?? item.hint) && (
          <small className="block text-grey text-small">{item.disabled ?? item.hint}</small>
        )}
      </span>
      {item.checked ? (
        <CheckIcon aria-hidden weight="bold" className="size-5 shrink-0" />
      ) : item.items ? (
        <CaretRightIcon aria-hidden className="size-4 shrink-0" />
      ) : (
        item.shortcut && <small className="text-grey text-small">{item.shortcut}</small>
      )}
    </>
  );
}

export interface MenuContentProps {
  items: MenuItem[];
  /** A line to search in the list: a select's, past nine choices. */
  search?: boolean;
  /** What stands above the lines: whose menu it is. */
  header?: React.ReactNode;
  /** Which of Radix's menus draws the lines. */
  menu: typeof Dropdown | typeof Context;
}

export interface MenuHeadProps {
  /** Whose menu it is: a face, a picture or an icon. */
  media: MediaProps;
  title: string;
  /** A line under the title: an address. */
  detail?: string;
}

/** The head of a menu, as its `header`: the face and the name of what it acts on, and its address. */
export function MenuHead({ media, title, detail }: MenuHeadProps) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-2 pt-2 pb-3">
      <Media {...media} size={40} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <b className="block truncate font-medium">{title}</b>
        {detail && <small className="block truncate text-grey text-small">{detail}</small>}
      </div>
    </div>
  );
}

/**
 * The lines of a menu, of three dots as of a right click. A list inside opens in place, its name on
 * top; the left arrow goes back.
 */
export function MenuLines({ items, search = false, header, menu }: MenuContentProps) {
  const t = useSharedMessages().ui.menu;
  const [path, setPath] = React.useState<Entry[]>([]);
  const [query, setQuery] = React.useState('');
  const list = React.useRef<HTMLDivElement>(null);
  const inside = path.at(-1);
  const shown = inside?.items ?? items;
  const found = query
    ? shown.filter(
        (item) =>
          typeof item === 'object' && 'label' in item && words(item.label).includes(words(query)),
      )
    : shown;

  // A list that opened in place takes the focus: the line it came from is gone.
  React.useEffect(() => {
    if (path.length > 0) {
      list.current?.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')?.focus();
    }
  }, [path]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a key of the whole list, its lines focused.
    <div
      ref={list}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' && path.length > 0) setPath(path.slice(0, -1));
      }}
    >
      <div
        aria-hidden
        className="mx-auto mt-1 mb-3 hidden h-1 w-11 rounded-full bg-handle phone:block"
      />
      {path.length === 0 && header}
      {search && (
        <label className="field-border mb-2 flex h-11 items-center gap-2 rounded-control border-edge px-[18px] focus-within:border-ink focus-within:shadow-halo">
          <MagnifyingGlassIcon aria-hidden className="size-5 shrink-0" />
          <input
            aria-label={t.search}
            placeholder={t.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // The menu's own keys (typing to find a line) stay out of the field.
            onKeyDown={(event) => {
              if (event.key === 'Escape') return;
              event.stopPropagation();
              if (event.key === 'ArrowDown' || event.key === 'Enter') {
                event.preventDefault();
                const first = list.current?.querySelector<HTMLElement>('[role^="menuitem"]');
                if (event.key === 'Enter') first?.click();
                else first?.focus();
              }
            }}
            className="-my-[1.5px] h-11 min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
      )}
      {inside && (
        <menu.Label className="px-3 pt-1 pb-1 text-grey text-small">{inside.label}</menu.Label>
      )}
      {found.map((item, index) => {
        if (item === 'line') {
          return <menu.Separator key={index} className="mx-3 my-2 h-px bg-line" />;
        }
        if ('heading' in item) {
          return (
            <menu.Label
              key={item.heading}
              className="px-3 pt-3 pb-1 text-grey text-small first:pt-1"
            >
              {item.heading}
            </menu.Label>
          );
        }
        const shared = {
          className: cn(row, item.danger && danger),
          disabled: item.disabled !== undefined,
          onSelect: (event: Event) => {
            if (item.items) {
              event.preventDefault();
              setPath([...path, item]);
              setQuery('');
            } else item.onSelect?.();
          },
        };
        return item.checked === undefined ? (
          <menu.Item key={item.id} {...shared}>
            <RowContent item={item} />
          </menu.Item>
        ) : (
          <menu.CheckboxItem key={item.id} checked={item.checked} {...shared}>
            <RowContent item={item} />
          </menu.CheckboxItem>
        );
      })}
    </div>
  );
}

export interface MenuProps {
  items: MenuItem[];
  /** The button that opens it: it takes a ref and the props given to it. */
  trigger: React.ReactElement;
  search?: boolean;
  open?: boolean | undefined;
  onOpenChange?: (open: boolean) => void;
  align?: 'start' | 'center' | 'end';
  /** As wide as its button at least, as under a field. */
  matchWidth?: boolean;
  header?: React.ReactNode;
  className?: string;
}

/** The actions of a thing, under its three dots. A sheet at the bottom of a phone. */
export function Menu({
  items,
  trigger,
  search,
  open,
  onOpenChange,
  align = 'start',
  matchWidth = false,
  header,
  className,
}: MenuProps) {
  const container = usePortalContainer();
  const [own, setOwn] = React.useState(false);
  const shown = open ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const touched = React.useRef(false);
  return (
    <Dropdown.Root open={shown} onOpenChange={change}>
      <Dropdown.Trigger
        asChild
        // A finger opens it once lifted: a sheet rising under it would take its release.
        onPointerDown={(event) => {
          touched.current = event.pointerType === 'touch';
          if (touched.current) event.preventDefault();
        }}
        onClick={() => {
          if (touched.current) change(!shown);
          touched.current = false;
        }}
      >
        {trigger}
      </Dropdown.Trigger>
      <Dropdown.Portal container={container}>
        <Dropdown.Content
          data-sheet
          data-screen
          align={align}
          sideOffset={8}
          collisionPadding={8}
          className={cn(
            surface,
            matchWidth && 'min-w-[max(240px,var(--radix-dropdown-menu-trigger-width))]',
            className,
          )}
        >
          <MenuLines
            items={items}
            menu={Dropdown}
            header={header}
            {...(search !== undefined && { search })}
          />
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

/** The same list, by a right click (or a long press) on what it acts on. */
export function ContextMenu({
  items,
  children,
}: {
  items: MenuItem[];
  children: React.ReactElement;
}) {
  const container = usePortalContainer();
  return (
    <Context.Root>
      <Context.Trigger asChild>{children}</Context.Trigger>
      <Context.Portal container={container}>
        <Context.Content data-sheet data-screen collisionPadding={8} className={surface}>
          <MenuLines items={items} menu={Context} />
        </Context.Content>
      </Context.Portal>
    </Context.Root>
  );
}
