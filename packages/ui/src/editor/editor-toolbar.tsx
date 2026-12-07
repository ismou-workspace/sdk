import type * as React from 'react';
import { Button } from '../components/button.tsx';
import { cn } from '../lib/cn.ts';

/**
 * The floating bar of a text editor, over what is selected (bold, a link, turning a paragraph
 * into a heading): a card holding ghost icon buttons in one row. The editor places it; it only
 * draws. Toolbars of this kind are the editors' only chrome: a page of text keeps no bar of its
 * own.
 */
export function EditorToolbar({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      role="toolbar"
      data-slot="editor-toolbar"
      className={cn(
        'flex items-center gap-0.5 rounded-xl bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-border',
        'fade-in-0 zoom-in-95 animate-in',
        className,
      )}
      {...props}
    />
  );
}

export interface EditorToolbarButtonProps
  extends Omit<React.ComponentProps<'button'>, 'children' | 'aria-label'> {
  /** What it does ("Bold"): its accessible name and its hint on hover. */
  label: string;
  /** Its Phosphor icon (`regular`). */
  icon: React.ReactNode;
  /** A mark or a block that is on where the selection is: the button shows it pressed. */
  active?: boolean;
  /** A shortcut doing the same ("⌘B"), added to the hint. */
  shortcut?: string;
}

/** One button of an `EditorToolbar`: a toggle (`active`) or a plain action. */
export function EditorToolbarButton({
  label,
  icon,
  active,
  shortcut,
  ...props
}: EditorToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      title={shortcut ? `${label} (${shortcut})` : label}
      // The selection stays where it is: a click never takes the focus out of the text.
      onMouseDown={(event) => event.preventDefault()}
      {...props}
    >
      {icon}
    </Button>
  );
}

/** A thin line between the groups of an `EditorToolbar`. */
export function EditorToolbarSeparator({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-slot="editor-toolbar-separator"
      className={cn('mx-0.5 h-5 w-px bg-border', className)}
    />
  );
}

export interface EditorBlockHandleProps extends Omit<React.ComponentProps<'button'>, 'children'> {
  /** What it does ("Drag to move"). */
  label: string;
  /** Its Phosphor icon (a grip). */
  icon: React.ReactNode;
}

/**
 * The grip beside the block under the pointer: dragging it moves the block, a click selects it.
 * The editor places it (Tiptap's drag handle); it only draws.
 */
export function EditorBlockHandle({ label, icon, className, ...props }: EditorBlockHandleProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-slot="editor-block-handle"
      className={cn(
        'flex h-6 w-5 cursor-grab items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-ring active:cursor-grabbing [&_svg]:size-4',
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  );
}
