import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { type Held, useDrag } from '../act/drag.tsx';
import { ContextMenu } from '../act/menu.tsx';
import type { RowPick } from '../act/row-selection.ts';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { useCopy } from '../lib/use-copy.ts';
import { Avatar } from '../show/avatar.tsx';
import { GroupTitle, PickCircle } from '../show/list.tsx';

export interface DirectoryEntry {
  id: string;
  name: string;
  /** What it files under, when it isn't the name: a last name. */
  sortName?: string;
  /** A second line under the name. */
  detail?: string;
  photo?: string;
  seed?: string;
  phone?: string;
  email?: string;
  /** Where the address writes; `mailto:` by default. */
  emailHref?: string;
  /** Small marks at the end: a star, where it is kept. */
  end?: React.ReactNode;
  onOpen: () => void;
  selection?: RowPick;
  /** Its menu, by a right click. */
  actions?: MenuItem[];
  /** It can be held and dropped on the places of a `DropBar`, inside a `DragArea`. */
  drag?: Held;
}

export interface DirectoryGroup {
  id: string;
  title: string;
  entries: readonly DirectoryEntry[];
}

/** The entries under their first letter, both in the language's order, `#` last. */
export function byLetter(entries: readonly DirectoryEntry[], locale: string) {
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });
  const groups: { letter: string; entries: DirectoryEntry[] }[] = [];
  const filed = (entry: DirectoryEntry) => (entry.sortName ?? entry.name).trim();
  for (const entry of [...entries].sort((a, b) => collator.compare(filed(a), filed(b)))) {
    const first = [...filed(entry)][0] ?? '';
    // An accented letter files under its plain one.
    const letter = /\p{L}/u.test(first)
      ? first.normalize('NFD').replace(/\p{M}/gu, '').toLocaleUpperCase(locale)
      : '#';
    const group = groups.find((candidate) => candidate.letter === letter);
    if (group) group.entries.push(entry);
    else groups.push({ letter, entries: [entry] });
  }
  return groups.sort((a, b) => Number(a.letter === '#') - Number(b.letter === '#'));
}

/** On a tinted page the second line is ink, as the page's own rows: grey only on a white one. */
const beside =
  'relative z-local-1 min-h-11 truncate text-left text-grey text-small on-light:text-ink phone:hidden';

/** A finger held this long picks a row. */
const LONG_PRESS_MS = 500;

function Phone({ name, number }: { name: string; number: string }) {
  const t = useSharedMessages().ui.directory;
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      onClick={() => void copy(number)}
      aria-label={t.copyNumber(name, number)}
      className={cn(beside, 'tabular-nums')}
    >
      {copied ? t.copied : number}
    </button>
  );
}

const NO_DRAG: Held = { id: '', label: '' };

function Line({ entry, photos }: { entry: DirectoryEntry; photos: boolean }) {
  const t = useSharedMessages().ui.directory;
  const common = useSharedMessages().common;
  const { selection } = entry;
  const drag = useDrag(entry.drag ?? { ...NO_DRAG, id: entry.id }, { disabled: !entry.drag });
  const press = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const long = React.useRef(false);
  const lift = () => clearTimeout(press.current);
  const open = (event: React.MouseEvent) => {
    const several = event.shiftKey || event.ctrlKey || event.metaKey;
    if (selection && (long.current || selection.choosing || several)) {
      if (!long.current) selection.onPick({ range: event.shiftKey });
      long.current = false;
      return;
    }
    entry.onOpen();
  };
  const small = entry.detail ?? entry.phone ?? entry.email;
  // A finger's long press picks: the menu is the pointer's.
  const menu = entry.actions && window.matchMedia?.('(hover: hover)').matches;
  const row = (
    <li
      ref={drag.ref}
      {...drag.props}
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
      onKeyDown={(event) => {
        if (selection && event.key.toLowerCase() === 'x' && !event.ctrlKey && !event.metaKey) {
          event.preventDefault();
          selection.onPick({ range: event.shiftKey });
        }
      }}
      className={cn(
        'group/row relative grid min-h-14 items-center gap-3 rounded-inner p-2 transition-[background-color] duration-quick compact:min-h-11 compact:py-1.5 hoverable:bg-veil',
        photos || selection?.choosing
          ? 'grid-cols-[auto_minmax(0,1fr)_150px_minmax(0,1.3fr)_64px] phone:grid-cols-[auto_minmax(0,1fr)_auto]'
          : 'grid-cols-[minmax(0,1fr)_150px_minmax(0,1.3fr)_64px] phone:grid-cols-[minmax(0,1fr)_auto]',
        selection?.picked && 'bg-tint-soft hoverable:bg-tint-soft',
        drag.held && 'opacity-30',
      )}
    >
      {(photos || selection?.choosing) && (
        <span className="peer/media relative flex shrink-0">
          <Avatar
            name={entry.name}
            size={44}
            {...(entry.photo && { photo: entry.photo })}
            {...(entry.seed && { seed: entry.seed })}
            className="compact:size-8!"
          />
        </span>
      )}
      {selection && (
        <PickCircle
          checked={selection.picked}
          label={common.select(entry.name)}
          onClick={(event) => selection.onPick({ range: event.shiftKey })}
          className={cn(
            'absolute top-1/2 left-2 z-local-2 -translate-y-1/2 compact:size-8',
            !selection.choosing &&
              'opacity-0 focus-visible:opacity-100 peer-hover/media:opacity-100 hover:opacity-100 [@media(hover:none)]:pointer-events-none',
          )}
        />
      )}
      <button
        type="button"
        data-entry={entry.id}
        onClick={open}
        className="flex min-h-11 min-w-0 flex-col justify-center text-left after:absolute after:inset-0 after:rounded-inner"
      >
        <b className="block w-full truncate font-medium">{entry.name}</b>
        {small && (
          <small
            className={cn(
              'block w-full truncate text-grey text-small on-light:text-ink',
              !entry.detail && 'hidden phone:block',
            )}
          >
            {small}
          </small>
        )}
      </button>
      {entry.phone ? (
        <Phone name={entry.name} number={entry.phone} />
      ) : (
        <span className="phone:hidden" />
      )}
      {entry.email ? (
        <a
          href={entry.emailHref ?? `mailto:${entry.email}`}
          aria-label={t.write(entry.name, entry.email)}
          draggable={false}
          className={cn(beside, 'flex items-center')}
        >
          <span className="truncate">{entry.email}</span>
        </a>
      ) : (
        <span className="phone:hidden" />
      )}
      <span className="flex items-center justify-end gap-2">{entry.end}</span>
    </li>
  );
  return menu && entry.actions ? <ContextMenu items={entry.actions}>{row}</ContextMenu> : row;
}

function Lines({ entries, photos }: { entries: readonly DirectoryEntry[]; photos: boolean }) {
  return (
    <ul className="grid gap-1 *:min-w-0">
      {entries.map((entry) => (
        <Line key={entry.id} entry={entry} photos={photos} />
      ))}
    </ul>
  );
}

/**
 * People by letter, or in the groups given, or one flat list: the number and the mail read in the
 * row; a number copies, a mail writes.
 */
export function Directory({
  entries,
  groups,
  flat = false,
  photos = true,
  className,
}: {
  entries: readonly DirectoryEntry[];
  /** Instead of the letters: titled parts, already in their order. */
  groups?: readonly DirectoryGroup[];
  /** Instead of the letters: one list, in the order given. */
  flat?: boolean;
  /** Without them, a row is its words alone. */
  photos?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  if (groups) {
    return (
      <div className={cn('grid grid-cols-1 gap-5', className)}>
        {groups.map((group) => (
          <section key={group.id}>
            <GroupTitle level={2}>
              {group.title}
              <span className="ml-2 font-normal text-grey text-small">{group.entries.length}</span>
            </GroupTitle>
            <Lines entries={group.entries} photos={photos} />
          </section>
        ))}
      </div>
    );
  }
  if (flat) {
    return (
      <div className={cn('grid grid-cols-1', className)}>
        <Lines entries={entries} photos={photos} />
      </div>
    );
  }
  return (
    <div className={cn('grid grid-cols-1', className)}>
      {byLetter(entries, locale).map((group) => (
        <section key={group.letter} className="grid grid-cols-[44px_minmax(0,1fr)] items-start">
          <h3 className="pt-4.5 text-left text-subtitle">{group.letter}</h3>
          <Lines entries={group.entries} photos={photos} />
        </section>
      ))}
    </div>
  );
}
