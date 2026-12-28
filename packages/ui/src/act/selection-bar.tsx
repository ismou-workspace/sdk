import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ChatCircleIcon, DotsThreeIcon, XIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import type { Action } from '../lib/types.ts';
import { IconButton } from './icon-button.tsx';
import { Menu } from './menu.tsx';

export interface SelectionBarProps {
  count: number;
  /** More about what is selected: its weight. */
  detail?: string;
  /** Four show, fewer where there is no room; the others go behind three dots. */
  actions: Action[];
  onAskArtemis?: () => void;
  onDone: () => void;
  className?: string;
}

const onInk = 'hoverable:bg-white/15 aria-expanded:bg-white/15';
/** An action's button, and what the bar keeps for its count. */
const BUTTON = 44;
const KEPT = 90;
const SHOWN = 4;

/** How many actions the bar has room for, beside its other buttons: four at most. */
function useRoom(others: number, count: number) {
  const bar = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!bar.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(bar.current);
    return () => observer.disconnect();
  }, []);
  const slots = width > 0 ? Math.floor((width - KEPT) / BUTTON) - others : Number.POSITIVE_INFINITY;
  let fit = Math.min(SHOWN, count);
  // The three dots take a slot too.
  if (count > fit || fit > slots) fit = Math.min(fit, slots - 1);
  return { bar, fit: Math.max(1, fit) };
}

/** Takes the bar's place, at its size, while things are selected. Escape closes it. */
export function SelectionBar({
  count,
  detail,
  actions,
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
  const { bar, fit } = useRoom(onAskArtemis ? 2 : 1, actions.length);
  const shown = actions.slice(0, fit);
  const rest = actions.slice(fit);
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
        {t.selected(count)}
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
      {rest.length > 0 && (
        <Menu
          align="end"
          items={rest.map((action) => ({
            id: action.id,
            label: action.label,
            ...(action.icon && { icon: action.icon }),
            ...(action.danger && { danger: true }),
            ...(action.off
              ? { disabled: action.off }
              : action.items
                ? { items: action.items }
                : { onSelect: () => void action.onAct() }),
          }))}
          trigger={<IconButton icon={DotsThreeIcon} weight="bold" label={more} className={onInk} />}
        />
      )}
      {onAskArtemis && (
        <IconButton
          icon={ChatCircleIcon}
          label={t.askArtemis}
          onClick={onAskArtemis}
          className={onInk}
        />
      )}
      <IconButton icon={XIcon} weight="bold" label={done} onClick={onDone} className={onInk} />
    </div>
  );
}
