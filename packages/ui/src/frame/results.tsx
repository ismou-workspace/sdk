import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { Artemis } from '../artemis/artemis.tsx';
import { cn } from '../lib/cn.ts';
import { Media, type MediaProps } from '../show/media.tsx';

/** How many of one app's results show. */
const PER_GROUP = 5;

export interface Result {
  id: string;
  title: string;
  /** Where it is, beside the title. */
  detail?: string;
  media: MediaProps;
}

export interface ResultGroup {
  id: string;
  /** The app's name, when there is more than one. */
  title?: string;
  results: readonly Result[];
}

const shownOf = (groups: readonly ResultGroup[]) =>
  groups.flatMap((group) => group.results.slice(0, PER_GROUP));

/**
 * The keys of the list while the field keeps the focus: the arrows choose, `Enter` opens, `Ctrl
 * Enter` asks her. With no result (Artemis was touched), `Enter` is hers.
 */
export function useResultsKeys({
  query,
  groups,
  onOpen,
  onAsk,
}: {
  query: string;
  groups: readonly ResultGroup[];
  onOpen: (result: Result) => void;
  onAsk?: ((query: string) => void) | undefined;
}) {
  const [chosen, setChosen] = React.useState({ query, index: 0 });
  const results = shownOf(groups);
  const rows = results.length + (onAsk ? 1 : 0);
  const selected = chosen.query === query ? Math.min(chosen.index, Math.max(0, rows - 1)) : 0;
  const setSelected = (index: number) => setChosen({ query, index });
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!query.trim() || rows === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setSelected((selected + (event.key === 'ArrowDown' ? 1 : rows - 1)) % rows);
      return;
    }
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const result = results[selected];
    if ((event.ctrlKey || event.metaKey || !result) && onAsk) onAsk(query);
    else if (result) onOpen(result);
  };
  return { selected, setSelected, onKeyDown };
}

export interface ResultsProps {
  /** What was searched. */
  query: string;
  groups: readonly ResultGroup[];
  /** The row `useResultsKeys` chose, counted through the groups, asking her last. */
  selected: number;
  onSelect?: (index: number) => void;
  onOpen: (result: Result) => void;
  /** Absent while she sleeps. */
  onAsk?: ((query: string) => void) | undefined;
  /** The list's own, for the field's `aria-controls`; its rows are `<id>-<index>`. */
  id?: string;
  className?: string;
}

const row =
  'flex min-h-14 w-full items-center gap-3 rounded-inner p-2 text-left transition-colors duration-quick aria-selected:bg-veil';

const key = 'ml-auto shrink-0 whitespace-nowrap font-medium text-grey text-small phone:hidden';

/**
 * What the apps found, above the bar, at once and without Artemis: asking her is the last row,
 * always there. On a phone the list stops above the keyboard.
 */
export function Results({
  query,
  groups,
  selected,
  onSelect,
  onOpen,
  onAsk,
  id,
  className,
}: ResultsProps) {
  const t = useSharedMessages().ui.results;
  const own = React.useId();
  const listId = id ?? own;
  const empty = shownOf(groups).length === 0;
  let index = 0;
  const option = () => {
    const at = index++;
    return {
      id: `${listId}-${at}`,
      role: 'option' as const,
      'aria-selected': at === selected,
      tabIndex: -1,
      onPointerMove: () => onSelect?.(at),
    };
  };
  return (
    <div
      data-surface
      data-over
      className={cn(
        'max-h-[min(480px,calc(100dvh-100px))] animate-rise overflow-auto rounded-box bg-white p-2 shadow-float',
        className,
      )}
    >
      {empty && !onAsk && <p className="p-4 text-grey">{t.none(query)}</p>}
      {(!empty || onAsk) && (
        <div role="listbox" id={listId} aria-label={t.label} className="grid gap-1">
          {groups.map((group) => (
            // biome-ignore lint/a11y/useSemanticElements: a group of options, not of fields.
            <div key={group.id} role="group" aria-label={group.title} className="grid gap-1">
              {group.title && groups.length > 1 && (
                <p aria-hidden className="px-2 pt-2 text-grey text-small">
                  {group.title}
                </p>
              )}
              {group.results.slice(0, PER_GROUP).map((result) => {
                const props = option();
                return (
                  <button
                    key={result.id}
                    type="button"
                    {...props}
                    onClick={() => onOpen(result)}
                    className={row}
                  >
                    <Media {...result.media} size={40} />
                    <span className="min-w-0 truncate">
                      {result.title}
                      {result.detail && (
                        <span className="ml-2 text-grey text-small">{result.detail}</span>
                      )}
                    </span>
                    {props['aria-selected'] && (
                      <kbd className={cn(key, 'font-sans')}>{t.enter}</kbd>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
          {onAsk &&
            (() => {
              const props = option();
              return (
                <button type="button" {...props} onClick={() => onAsk(query)} className={row}>
                  <Artemis size={40} follows={false} />
                  <span className="min-w-0 truncate">{t.ask(query)}</span>
                  <kbd className={cn(key, 'font-sans')}>
                    {props['aria-selected'] ? t.enter : t.ctrlEnter}
                  </kbd>
                </button>
              );
            })()}
        </div>
      )}
    </div>
  );
}
