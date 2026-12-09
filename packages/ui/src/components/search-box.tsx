import { useSharedMessages } from '@ismou-workspace/translations/react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { useEffect, useRef } from 'react';
import { PANEL_SURFACE_CLASS_NAME } from '../layout/panel.tsx';
import { cn } from '../lib/cn.ts';
import { isModShortcut, modShortcutAria } from '../lib/keyboard.ts';
import { Button } from './button.tsx';
import { ShortcutHint } from './shortcut-hint.tsx';

export interface SearchBoxProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Called on Enter, with the current value. */
  onSubmit?: (value: string) => void;
  placeholder?: string;
  /**
   * Runs before the box's own keys (Enter submits, Escape clears), e.g. ArrowDown to move into
   * the results. Call `event.preventDefault()` to skip the built-in handling.
   */
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  /** Accessible name of the input. Defaults to "Search". */
  label?: string;
  /**
   * Focuses the box on ⌘K (macOS) / Ctrl K anywhere on the page, and shows the hint. Off by
   * default: in an app, that shortcut opens its `SearchPalette`.
   */
  shortcut?: boolean;
  /**
   * No surface of its own: its container is the search bar (a `Panel` `flush` band at the top of
   * a small window), the box filling it.
   */
  bare?: boolean;
  id?: string;
  className?: string;
}

/**
 * A search inside a page (filtering one list): a quiet, controlled input with a leading icon, a
 * clear button when it has a value, and optionally a keyboard shortcut (⌘K / Ctrl K) that
 * focuses it from anywhere. The search across an app is its `SearchPalette`.
 * Escape clears the value, or leaves the box when it is already empty.
 */
export function SearchBox({
  value,
  onValueChange,
  onSubmit,
  onKeyDown,
  placeholder: placeholderProp,
  label: labelProp,
  shortcut = false,
  bare = false,
  id,
  className,
}: SearchBoxProps) {
  const t = useSharedMessages();
  const placeholder = placeholderProp ?? t.common.search;
  const label = labelProp ?? t.common.search;
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isModShortcut(event, 'k')) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcut]);

  const clear = () => {
    onValueChange('');
    input.current?.focus();
  };

  return (
    <div data-slot="search-box" className={cn('group/search relative w-full', className)}>
      <MagnifyingGlassIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        ref={input}
        id={id}
        type="search"
        aria-label={label}
        aria-keyshortcuts={shortcut ? modShortcutAria('k') : undefined}
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === 'Enter') {
            onSubmit?.(value);
          } else if (event.key === 'Escape') {
            event.preventDefault();
            if (value) onValueChange('');
            else event.currentTarget.blur();
          }
        }}
        className={cn(
          bare
            ? 'h-full bg-transparent'
            : [PANEL_SURFACE_CLASS_NAME, 'h-9 focus-visible:border-ring focus-ring'],
          'peer w-full min-w-0 border border-transparent pr-16 pl-9 text-sm outline-none transition-[background-color,border-color,box-shadow] placeholder:text-muted-foreground',
          '[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none',
        )}
      />
      {value ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t.ui.searchBox.clear}
          onClick={clear}
          className="absolute top-1/2 right-2 size-6 -translate-y-1/2 rounded-sm text-muted-foreground"
        >
          <XIcon className="size-3.5" />
        </Button>
      ) : (
        shortcut && (
          <ShortcutHint
            letter="k"
            className="absolute top-1/2 right-2 -translate-y-1/2 peer-focus-visible:opacity-0"
          />
        )
      )}
    </div>
  );
}
