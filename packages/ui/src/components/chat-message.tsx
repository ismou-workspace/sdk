import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button, type ButtonProps } from './button.tsx';

export interface ChatMessageProps extends React.ComponentProps<'article'> {
  /**
   * Who wrote it: a person's message sits in a bubble on the end side, the assistant's reads as
   * the page itself, across the column.
   */
  author: 'person' | 'assistant';
  /** Under the message: its `ChatMessageActions`. */
  footer?: React.ReactNode;
  /**
   * The assistant's own: who answers (its `Mascot`), in a gutter on the start side, at the top.
   * Show it on the latest answer only, and pass `null` on the others: their gutter stays, so the
   * text never shifts when the avatar moves on.
   */
  avatar?: React.ReactNode;
  /**
   * The message people came to (a search's result): ringed in the primary for a moment, once
   * scrolled into view.
   */
  highlighted?: boolean;
}

/** One message of a `ChatThread`. */
export function ChatMessage({
  author,
  footer,
  avatar,
  highlighted = false,
  className,
  children,
  ...props
}: ChatMessageProps) {
  const message = (
    <article
      data-slot="chat-message"
      data-author={author}
      data-highlighted={highlighted || undefined}
      className={cn(
        'group/message flex min-w-0 flex-col gap-2 rounded-xl outline-2 outline-transparent outline-offset-8 transition-[outline-color] duration-500',
        'data-[highlighted]:outline-ring/50',
        author === 'person' && 'items-end',
        className,
      )}
      {...props}
    >
      {author === 'person' ? (
        <div className="flex max-w-xl flex-col items-end gap-2">{children}</div>
      ) : (
        <div className="flex min-w-0 flex-col gap-4">{children}</div>
      )}
      {footer}
    </article>
  );
  if (author === 'person' || avatar === undefined) return message;
  return (
    <div data-slot="chat-message-row" className="flex min-w-0 gap-3">
      <div data-slot="chat-message-avatar" className="flex w-7 shrink-0 justify-center pt-0.5">
        {avatar}
      </div>
      <div className="min-w-0 flex-1">{message}</div>
    </div>
  );
}

/** What a person wrote, in their bubble: plain text, lines kept. */
export function ChatBubble({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="chat-bubble"
      className={cn(
        'whitespace-pre-wrap wrap-anywhere rounded-xl bg-muted px-4 py-2.5 text-sm leading-relaxed',
        className,
      )}
      {...props}
    />
  );
}

export interface ChatMessageActionsProps extends React.ComponentProps<'div'> {
  /**
   * Shown only while the message is hovered or focused (always on small screens). Keep the
   * latest message's actions in view with `false`.
   */
  revealOnHover?: boolean;
}

/** The actions on a message (copy, edit, retry) and its `BranchPicker`, in one quiet row. */
export function ChatMessageActions({
  revealOnHover = true,
  className,
  ...props
}: ChatMessageActionsProps) {
  return (
    <div
      data-slot="chat-message-actions"
      className={cn(
        'flex items-center gap-0.5 text-muted-foreground transition-opacity',
        revealOnHover && 'focus-within:opacity-100 group-hover/message:opacity-100 md:opacity-0',
        className,
      )}
      {...props}
    />
  );
}

export interface ChatMessageActionProps extends Omit<ButtonProps, 'variant' | 'size'> {
  /** What it does, read by assistive technologies and shown on hover. */
  label: string;
}

/** An icon button of `ChatMessageActions`. */
export function ChatMessageAction({ label, ...props }: ChatMessageActionProps) {
  return <Button variant="ghost" size="icon-sm" aria-label={label} title={label} {...props} />;
}
