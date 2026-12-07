import { useSharedMessages } from '@ismou-workspace/translations/react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { PANEL_SURFACE_CLASS_NAME } from '../layout/panel.tsx';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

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
  id?: string;
  className?: string;
}

function isApplePlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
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
  id,
  className,
}: SearchBoxProps) {
  const t = useSharedMessages();
  const placeholder = placeholderProp ?? t.common.search;
  const label = labelProp ?? t.common.search;
  const input = useRef<HTMLInputElement>(null);
  const [apple] = useState(isApplePlatform);

  useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || event.altKey || event.shiftKey) return;
      if (!(event.metaKey || event.ctrlKey)) return;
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
        aria-keyshortcuts={shortcut ? (apple ? 'Meta+K' : 'Control+K') : undefined}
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
          PANEL_SURFACE_CLASS_NAME,
          'peer h-9 w-full min-w-0 border border-transparent pr-16 pl-9 text-sm outline-none transition-[background-color,border-color,box-shadow] placeholder:text-muted-foreground',
          'focus-visible:border-ring focus-ring',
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
          <kbd
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-2 hidden h-5 -translate-y-1/2 select-none items-center gap-0.5 rounded-sm border bg-card px-1.5 font-medium font-sans text-xs text-muted-foreground sm:inline-flex peer-focus-visible:opacity-0"
          >
            {apple ? '⌘' : 'Ctrl'}
            <span>K</span>
          </kbd>
        )
      )}
    </div>
  );
}
