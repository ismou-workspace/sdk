import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ChatCircleIcon, DotsThreeIcon, SelectionAllIcon, XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import type { Action, MenuItem } from '../lib/types.ts';
import { IconButton } from './icon-button.tsx';
import { Menu } from './menu.tsx';

export interface SelectionBarProps {
  count: number;
  /** More about what is selected: its weight. */
  detail?: string;
  /** Four show, fewer where there is no room; the others go behind three dots. */
  actions: Action[];
  /** Selects every one shown: the bar's first action. */
  onSelectAll?: () => void;
  /** Behind the three dots: the chat about what is selected. */
  onAskArtemis?: () => void;
  onDone: () => void;
  className?: string;
}

const onInk = 'hoverable:bg-white/15 aria-expanded:bg-white/15';
/** An action's button, and what the bar keeps for its text and its close button. */
const BUTTON = 44;
const KEPT = 90;
const SHOWN = 4;

/** How many buttons the bar has room for, beside its text and its close button. */
function useRoom() {
  const bar = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!bar.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(bar.current);
    return () => observer.disconnect();
  }, []);
  const slots = width > 0 ? Math.floor((width - KEPT) / BUTTON) - 1 : Number.POSITIVE_INFINITY;
  return { bar, slots };
}

/** Takes the bar's place, at its size, while things are selected. Escape closes it. */
export function SelectionBar({
  count,
  detail,
  actions,
  onSelectAll,
  onAskArtemis,
  onDone,
  className,
}: SelectionBarProps) {
  const t = useSharedMessages().ui.selection;
  const done = useSharedMessages().common.done;
  const more = useSharedMessages().common.moreActions;
  const latest = React.useRef(onDone);
  latest.current = onDone;
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) latest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const { bar, slots } = useRoom();
  const all: Action[] = onSelectAll
    ? [
        { id: 'select-all', label: t.selectAll, icon: SelectionAllIcon, onAct: onSelectAll },
        ...actions,
      ]
    : actions;
  // Four at most; the three dots take a slot, and they always stand when Ask Artemis is behind them.
  let fit = Math.max(0, Math.min(SHOWN, all.length, slots));
  if (onAskArtemis || all.length > fit) fit = Math.max(0, Math.min(fit, slots - 1));
  const shown = all.slice(0, fit);
  const rest = all.slice(fit);
  const overflow: MenuItem[] = rest.map((action) => ({
    id: action.id,
    label: action.label,
    ...(action.icon && { icon: action.icon }),
    ...(action.danger && { danger: true }),
    ...(action.off
      ? { disabled: action.off }
      : action.items
        ? { items: action.items }
        : { onSelect: () => void action.onAct() }),
  }));
  if (onAskArtemis) {
    if (overflow.length > 0) overflow.push('line');
    overflow.push({
      id: 'ask-artemis',
      label: t.askArtemis,
      icon: ChatCircleIcon,
      onSelect: onAskArtemis,
    });
  }
  return (
    <div
      ref={bar}
      data-on-ink
      role="toolbar"
      aria-label={t.label}
      className={cn(
        'flex h-14 items-center rounded-full bg-ink pr-1.5 pl-[22px] text-white shadow-float',
        className,
      )}
    >
      <b role="status" className="min-w-0 flex-1 truncate font-medium">
        {/* A phone says only the number: the words are the desk's. */}
        <span className="phone:hidden">{t.selected(count)}</span>
        <span className="hidden tabular-nums phone:inline">{count}</span>
        {detail && (
          <span className="ml-3 font-normal text-white/70 tabular-nums phone:hidden">{detail}</span>
        )}
      </b>
      {shown.map((action) => {
        const button = (
          <IconButton
            key={action.id}
            icon={action.icon ?? DotsThreeIcon}
            label={action.off ? `${action.label}. ${action.off}` : action.label}
            aria-disabled={action.off ? true : undefined}
            onClick={action.items && !action.off ? undefined : () => void action.onAct()}
            className={cn(onInk, action.off && 'opacity-40')}
          />
        );
        return action.items && !action.off ? (
          <Menu key={action.id} align="end" items={action.items} trigger={button} />
        ) : (
          button
        );
      })}
      {overflow.length > 0 && (
        <Menu
          align="end"
          items={overflow}
          trigger={<IconButton icon={DotsThreeIcon} weight="bold" label={more} className={onInk} />}
        />
      )}
      <IconButton icon={XIcon} weight="bold" label={done} onClick={onDone} className={onInk} />
    </div>
  );
}
