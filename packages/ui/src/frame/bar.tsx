import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowRightIcon, ArrowUpIcon, MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Menu } from '../act/menu.tsx';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';

/** The one thing to make here, or a menu of them. */
export type BarAdd = { label: string; onAct: () => void } | { label: string; items: MenuItem[] };

/** How the bar was opened: to search, or straight to Artemis. */
export type BarMode = 'search' | 'ask';

export interface BarProps {
  /** The app button, at the left: a `Launcher`. */
  app?: React.ReactNode;
  /** What is written. It stays here until whatever opens the bar has it. */
  value: string;
  onValueChange: (value: string) => void;
  /** A click in the field, `/`, `Ctrl K` or `Ctrl J`. Focus by `Tab` alone opens nothing. */
  onOpen?: (mode: BarMode) => void;
  /** `Enter` or the arrow, with something written. */
  onSubmit: (value: string) => void;
  /** Left out: a magnifier in its place, which focuses the field. */
  add?: BarAdd;
  /** The arrow asks Artemis (up) rather than going somewhere. */
  asks?: boolean;
  placeholder?: string;
  /** Why nothing can be written: said in the field, which is disabled. */
  unavailable?: string;
  /** Whether `/`, `Ctrl K` and `Ctrl J` reach the field from anywhere. */
  shortcuts?: boolean;
  /** What else the field needs: its keys, what it controls. */
  field?: Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'placeholder' | 'disabled'>;
  ref?: React.Ref<HTMLInputElement>;
  className?: string;
}

const writes = (element: EventTarget | null) =>
  element instanceof HTMLElement &&
  (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName));

const inkButton =
  'grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-[background-color,scale] duration-quick hoverable:bg-ink-soft active:scale-[0.94]';

/** `/` and `Ctrl K` to search, `Ctrl J` to ask: not while another field is written in. */
function useBarShortcuts(
  field: React.RefObject<HTMLInputElement | null>,
  active: boolean,
  onOpen: ((mode: BarMode) => void) | undefined,
) {
  const open = React.useRef(onOpen);
  open.current = onOpen;
  React.useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      const command = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      const mode =
        command && key === 'j'
          ? 'ask'
          : (command && key === 'k') || (!command && !event.altKey && key === '/')
            ? 'search'
            : undefined;
      if (!mode || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      if (!command && writes(event.target)) return;
      event.preventDefault();
      field.current?.focus();
      open.current?.(mode);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [field, active]);
}

/**
 * The one place to search, ask, add and change app. It never moves. White, 56 high: the app at the
 * left, the field, and the one ink button of the screen: a plus (or a magnifier, with nothing to
 * add) at rest, an arrow once writing.
 */
export function Bar({
  app,
  value,
  onValueChange,
  onOpen,
  onSubmit,
  add,
  asks = true,
  placeholder,
  unavailable,
  shortcuts = true,
  field,
  ref,
  className,
}: BarProps) {
  const t = useSharedMessages().ui.bar;
  const own = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => own.current as HTMLInputElement, []);
  useBarShortcuts(own, shortcuts && unavailable === undefined, onOpen);
  const text = value.trim();
  const hint = unavailable ?? placeholder ?? t.placeholder;
  const Arrow = asks ? ArrowUpIcon : ArrowRightIcon;
  const plus = <PlusIcon aria-hidden weight="bold" className="size-5" />;
  return (
    <search>
      <form
        data-surface
        onSubmit={(event) => {
          event.preventDefault();
          if (text) onSubmit(value);
        }}
        className={cn(
          'bar-ring flex h-14 items-center gap-1 rounded-box bg-white px-1.5 shadow-float transition-shadow duration-quick',
          className,
        )}
      >
        {app ?? <span className="w-3 shrink-0" />}
        <input
          autoComplete="off"
          aria-label={hint}
          {...field}
          ref={own}
          value={value}
          placeholder={hint}
          disabled={unavailable !== undefined}
          onChange={(event) => onValueChange(event.target.value)}
          onClick={(event) => {
            field?.onClick?.(event);
            onOpen?.('search');
          }}
          className="h-full w-0 min-w-0 flex-1 text-ellipsis bg-transparent px-2 text-reading outline-none"
        />
        {text ? (
          <button type="submit" data-ink aria-label={asks ? t.ask : t.go} className={inkButton}>
            <Arrow aria-hidden weight="bold" className="size-5" />
          </button>
        ) : add ? (
          'items' in add ? (
            <Menu
              align="end"
              items={add.items}
              trigger={
                <button type="button" data-ink aria-label={add.label} className={inkButton}>
                  {plus}
                </button>
              }
            />
          ) : (
            <button
              type="button"
              data-ink
              aria-label={add.label}
              onClick={add.onAct}
              className={inkButton}
            >
              {plus}
            </button>
          )
        ) : (
          // Nothing to add: the one ink button still searches, by focusing the field.
          <button
            type="button"
            data-ink
            aria-label={t.find}
            onClick={() => own.current?.focus()}
            className={inkButton}
          >
            <MagnifyingGlassIcon aria-hidden weight="bold" className="size-5" />
          </button>
        )}
      </form>
    </search>
  );
}
