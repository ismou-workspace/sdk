import * as React from 'react';
import { MENU_ITEM_CLASS_NAME } from '../components/dropdown-menu.tsx';
import { cn } from '../lib/cn.ts';

export interface EditorCommand {
  id: string;
  /** Its name ("Heading 1"). */
  label: string;
  /** A Phosphor icon (`regular`). */
  icon: React.ReactNode;
  /** What it adds, in a few words, under its name. */
  description?: string;
  /** The heading of its group ("Basic blocks"): commands of one group follow each other. */
  group?: string;
}

export interface EditorCommandMenuProps {
  /** The commands matching what was typed after the trigger (`/`), in order. */
  commands: readonly EditorCommand[];
  /** The command Enter would run, moved by the arrow keys (the editor handles the keys). */
  activeIndex: number;
  onSelect: (command: EditorCommand) => void;
  /** The pointer moved over a command: it becomes the active one. */
  onActiveIndexChange?: (index: number) => void;
  /** The menu's accessible name ("Insert a block"). */
  label: string;
  /** Shown when nothing matches ("No block matches"). */
  emptyLabel: string;
  className?: string;
}

/**
 * The menu a text editor opens as `/` is typed: the blocks to insert, in groups, filtered by what
 * follows the `/`. The editor places it at the caret and drives it from the keyboard (arrows,
 * Enter, Escape): the focus stays in the text, so the menu is a listbox the caret's text owns,
 * its active option scrolled into view.
 */
export function EditorCommandMenu({
  commands,
  activeIndex,
  onSelect,
  onActiveIndexChange,
  label,
  emptyLabel,
  className,
}: EditorCommandMenuProps) {
  const listId = React.useId();
  const activeRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest' });
  });

  return (
    <div
      data-slot="editor-command-menu"
      className={cn(
        'z-50 flex max-h-80 w-72 flex-col overflow-y-auto overflow-x-hidden rounded-lg border bg-popover p-1.5 text-popover-foreground shadow-md',
        'fade-in-0 zoom-in-95 animate-in',
        className,
      )}
    >
      {commands.length === 0 ? (
        <p className="px-2 py-1.5 text-muted-foreground text-sm">{emptyLabel}</p>
      ) : (
        <div id={listId} role="listbox" aria-label={label} className="flex flex-col">
          {commands.map((command, index) => {
            const startsGroup =
              command.group !== undefined && command.group !== commands[index - 1]?.group;
            const active = index === activeIndex;
            return (
              <React.Fragment key={command.id}>
                {startsGroup && (
                  <div
                    role="presentation"
                    className="px-2 pt-2 pb-1 font-medium text-muted-foreground text-xs first:pt-0.5"
                  >
                    {command.group}
                  </div>
                )}
                {/* biome-ignore lint/a11y/useFocusableInteractive: an option chosen from the text, which keeps the focus. */}
                {/* biome-ignore lint/a11y/useKeyWithClickEvents: the text's arrow keys and Enter choose it. */}
                <div
                  ref={active ? activeRef : undefined}
                  role="option"
                  aria-selected={active}
                  data-highlighted={active || undefined}
                  className={cn(
                    MENU_ITEM_CLASS_NAME,
                    'gap-3 data-highlighted:bg-accent data-highlighted:text-accent-foreground',
                  )}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => {
                    if (!active) onActiveIndexChange?.(index);
                  }}
                  onClick={() => onSelect(command)}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted [&_svg]:size-4">
                    {command.icon}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{command.label}</span>
                    {command.description && (
                      <span className="truncate text-muted-foreground text-xs">
                        {command.description}
                      </span>
                    )}
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
