import { useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface Place {
  id: string;
  label: string;
  /** Given, the word is a link. */
  href?: string;
}

export interface WordsProps {
  /** Two to five places. */
  places: readonly Place[];
  current: string;
  /** A place picked: the app's router takes it, and a link isn't followed. */
  onSelect?: (id: string) => void;
  className?: string;
}

const word =
  'hit shrink-0 origin-[50%_72%] whitespace-nowrap rounded-word text-title leading-13 tracking-word text-ink transition-[scale] duration-move ease-move phone:text-subtitle phone:leading-11 aria-[current=page]:text-display aria-[current=page]:leading-13 aria-[current=page]:tracking-word aria-[current=page]:phone:text-display-phone aria-[current=page]:phone:leading-11 not-aria-[current]:hoverable:scale-110 not-aria-[current]:active:scale-[1.16]';

const still = () =>
  document.documentElement.dataset.motion === 'reduced' ||
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Each word starts from its old place and size and moves to its new one: the layout changes once,
 * and only transforms move.
 */
function useGrowth(nav: React.RefObject<HTMLElement | null>, current: string) {
  const before = React.useRef<{ current: string; words: { x: number; size: number }[] }>(undefined);
  React.useLayoutEffect(() => {
    if (!nav.current) return;
    const words = [...nav.current.querySelectorAll<HTMLElement>('[data-word]')];
    const now = words.map((one) => ({
      x: one.offsetLeft - (nav.current?.scrollLeft ?? 0),
      size: Number.parseFloat(getComputedStyle(one).fontSize),
    }));
    const last = before.current;
    before.current = { current, words: now };
    if (!last || last.current === current || last.words.length !== now.length || still()) return;
    words.forEach((one, index) => {
      const to = now[index] as { x: number; size: number };
      const from = last.words[index] as { x: number; size: number };
      const origin = '0 72%';
      one.animate?.(
        [
          {
            transform: `translateX(${from.x - to.x}px) scale(${from.size / to.size})`,
            transformOrigin: origin,
          },
          { transform: 'none', transformOrigin: origin },
        ],
        { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
    });
  });
}

/**
 * An app's places, written large: the biggest says where one is. A word is no button: no ground, it
 * grows. Beyond five, the rest is found by the bar. On a phone the row slides and fades at the edge.
 */
export function Words({ places, current, onSelect, className }: WordsProps) {
  const t = useSharedMessages().ui.words;
  const nav = React.useRef<HTMLElement>(null);
  useGrowth(nav, current);
  return (
    <nav
      ref={nav}
      aria-label={t.label}
      className={cn(
        'vt-words words-fade -mx-4 -my-2 flex min-w-0 flex-1 items-baseline gap-7 overflow-x-auto px-4 py-2 scrollbar-none phone:gap-4',
        className,
      )}
    >
      {places.map((place) => {
        const shared = {
          'data-word': true,
          'aria-current': place.id === current ? ('page' as const) : undefined,
          className: word,
        };
        return place.href === undefined ? (
          <button key={place.id} type="button" onClick={() => onSelect?.(place.id)} {...shared}>
            {place.label}
          </button>
        ) : (
          <a
            key={place.id}
            href={place.href}
            onClick={(event) => {
              if (!onSelect || event.metaKey || event.ctrlKey) return;
              event.preventDefault();
              onSelect(place.id);
            }}
            {...shared}
          >
            {place.label}
          </a>
        );
      })}
    </nav>
  );
}
