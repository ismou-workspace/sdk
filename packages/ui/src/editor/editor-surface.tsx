import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface EditorSurfaceProps extends React.ComponentProps<'div'> {
  /** The text can't be changed (a reader's): no caret, no placeholder. */
  readOnly?: boolean;
}

/**
 * Where a rich text editor (ProseMirror, Tiptap) mounts its content: a blank page in a readable
 * column, drawn by the design system (`[data-slot=editor-surface]` in styles.css): its title,
 * headings, lists and checklists, quotes, code, tables, pictures, links, the placeholders of empty
 * lines, the carets and names of the others editing with you, and the selection. No border and
 * no surface of its own: it is the page.
 */
export function EditorSurface({ readOnly = false, className, ...props }: EditorSurfaceProps) {
  return (
    <div
      data-slot="editor-surface"
      data-readonly={readOnly || undefined}
      className={cn('mx-auto w-full max-w-3xl', className)}
      {...props}
    />
  );
}
