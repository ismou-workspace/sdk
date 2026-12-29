import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretDownIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import { Menu } from '../act/menu.tsx';
import { Dialog } from '../feedback/dialog.tsx';
import { Spinner } from '../feedback/spinner.tsx';
import type { MenuItem } from '../lib/types.ts';
import { Avatar } from '../show/avatar.tsx';

/** Someone a thing can be shared with. */
export interface SharePerson {
  id: string;
  name: string;
  email: string;
  photo?: string;
  seed?: string;
}

export interface ShareLevel<L extends string> {
  value: L;
  label: string;
  /** What it allows, in a few words. */
  description?: string;
}

export interface ShareEntry<L extends string> {
  person: SharePerson;
  /** `owner` can't change; `mixed`: several things are shared, not all at the same level. */
  level: L | 'owner' | 'mixed';
  /**
   * Access that comes from a folder or a box above: said, and unchangeable here. Its name;
   * `null` when the account can't open it.
   */
  inheritedFrom?: string | null;
}

export interface ShareDialogProps<L extends string> {
  open: boolean;
  onClose: () => void;
  /** "Share “Pornic”". */
  title: string;
  description?: React.ReactNode;
  /** The signed-in account. */
  you: string;
  /** The owner first, then who has access; `undefined` while loading. */
  entries: readonly ShareEntry<L>[] | undefined;
  /** What can be granted, lowest first: people are added at the first. */
  levels: readonly ShareLevel<L>[];
  /** Words for a level held but not grantable. */
  levelLabel?: (level: L) => string;
  canManage: boolean;
  search: string;
  onSearchChange: (search: string) => void;
  /** People matching `search`; `undefined` while searching. */
  results: readonly SharePerson[] | undefined;
  onAdd: (person: SharePerson, level: L) => void;
  onChangeLevel: (personId: string, level: L) => void;
  /** Removes someone's access. */
  onRemove: (personId: string) => void;
  /** Gives up the signed-in account's own access: it asks first. */
  onLeave: () => void;
  /** A change is being saved. */
  busy?: boolean;
  /** Why it couldn't be loaded or saved. */
  error?: React.ReactNode;
}

const face = (person: SharePerson) => ({
  name: person.name,
  ...(person.photo && { photo: person.photo }),
  ...(person.seed && { seed: person.seed }),
});

/**
 * Who a thing is shared with, the same for a folder, a note, a calendar or a vault: search,
 * touch, done. What one can do is a pill at the end of the line; every change applies at once.
 */
export function ShareDialog<L extends string>({
  open,
  onClose,
  title,
  description,
  you,
  entries,
  levels,
  levelLabel,
  canManage,
  search,
  onSearchChange,
  results,
  onAdd,
  onChangeLevel,
  onRemove,
  onLeave,
  busy = false,
  error,
}: ShareDialogProps<L>) {
  const messages = useSharedMessages();
  const t = messages.ui.shareDialog;
  const headingId = React.useId();
  const [leaving, setLeaving] = React.useState(false);
  const labelOf = (level: ShareEntry<L>['level']) => {
    if (level === 'owner') return t.owner;
    if (level === 'mixed') return t.mixed;
    return levels.find((option) => option.value === level)?.label ?? levelLabel?.(level) ?? level;
  };
  const reached = new Set(entries?.map((entry) => entry.person.id));
  const candidates = results?.filter((person) => !reached.has(person.id) && person.id !== you);
  const [first] = levels;

  const menu = (entry: ShareEntry<L>): MenuItem[] => [
    ...levels.map((option) => ({
      id: option.value,
      label: option.label,
      ...(option.description && { hint: option.description }),
      checked: option.value === entry.level,
      onSelect: () => {
        if (option.value !== entry.level) onChangeLevel(entry.person.id, option.value);
      },
    })),
    'line',
    {
      id: 'remove',
      label: entry.person.id === you ? t.leave : t.removeAccess,
      danger: true,
      onSelect: () => (entry.person.id === you ? setLeaving(true) : onRemove(entry.person.id)),
    },
  ];

  const end = (entry: ShareEntry<L>) => {
    const label = labelOf(entry.level);
    const mine = entry.person.id === you;
    if (entry.level === 'owner' || entry.inheritedFrom !== undefined || (!canManage && !mine)) {
      return <span className="px-3 text-grey text-small">{label}</span>;
    }
    if (!canManage) {
      return (
        <>
          <span className="text-grey text-small">{label}</span>
          <Button size="small" disabled={busy} onClick={() => setLeaving(true)}>
            {t.leave}
          </Button>
        </>
      );
    }
    return (
      <Menu
        items={menu(entry)}
        align="end"
        trigger={
          <Button size="small" disabled={busy} aria-label={t.accessOf(entry.person.name, label)}>
            {label}
            <CaretDownIcon aria-hidden weight="bold" className="size-3.5" />
          </Button>
        }
      />
    );
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={title}
        wide
        actions={
          <Button variant="ink" onClick={onClose}>
            {messages.common.done}
          </Button>
        }
      >
        {description && <p>{description}</p>}
        {canManage && first && (
          <div className="grid gap-3">
            <label className="field-border flex h-11 items-center gap-2 rounded-control border-edge px-[18px] focus-within:border-ink focus-within:shadow-halo">
              <MagnifyingGlassIcon aria-hidden className="size-5 shrink-0" />
              <input
                type="search"
                aria-label={t.searchLabel}
                placeholder={t.searchLabel}
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                autoComplete="off"
                className="-my-[1.5px] h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder"
              />
              {search.trim() && !candidates && <Spinner />}
            </label>
            {candidates && candidates.length > 0 && (
              <ul aria-label={t.matchingPeople} className="flex flex-wrap gap-2">
                {candidates.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onAdd(person, first.value)}
                      aria-label={t.addPerson(person.name)}
                      className="flex h-11 items-center gap-2 rounded-full bg-mist pr-4 pl-1.5 font-medium text-small hoverable:bg-mist-deep disabled:opacity-[0.38]"
                    >
                      <Avatar {...face(person)} size={32} />
                      {person.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {search.trim() && candidates?.length === 0 && (
              <p className="text-grey text-small">{t.noOneElse}</p>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 gap-1">
          <h3 id={headingId} className="font-medium">
            {t.peopleWithAccess}
          </h3>
          {entries ? (
            <ul aria-labelledby={headingId}>
              {entries.map((entry) => (
                <li key={entry.person.id} className="flex min-h-14 items-center gap-3 p-2">
                  <Avatar {...face(entry.person)} size={44} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-medium">
                      {entry.person.id === you ? messages.common.you : entry.person.name}
                    </b>
                    <small className="block truncate text-grey text-small">
                      {entry.inheritedFrom === undefined
                        ? entry.person.email
                        : entry.inheritedFrom === null
                          ? t.inheritedAbove
                          : t.inherited(entry.inheritedFrom)}
                    </small>
                  </span>
                  {end(entry)}
                </li>
              ))}
            </ul>
          ) : (
            !error && <Spinner className="mx-auto my-4" label={t.loadingPeople} />
          )}
        </div>
        {error}
      </Dialog>
      <Dialog
        open={leaving}
        onClose={() => setLeaving(false)}
        title={t.leaveQuestion}
        actions={
          <>
            <Button onClick={() => setLeaving(false)}>{messages.common.cancel}</Button>
            <Button
              variant="danger"
              onClick={() => {
                setLeaving(false);
                onLeave();
              }}
            >
              {t.leave}
            </Button>
          </>
        }
      >
        <p>{t.leaveConsequence}</p>
      </Dialog>
    </>
  );
}
