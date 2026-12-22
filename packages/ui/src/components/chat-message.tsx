import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface ChatMessageProps extends React.ComponentProps<'article'> {
  /**
   * Who wrote it: a person's message sits in bubbles on the end side, the assistant's are its
   * replies (`ChatReply` bubbles) on the start side.
   */
  author: 'person' | 'assistant';
  /**
   * The message people came to (a search's result): ringed in the primary for a moment, once
   * scrolled into view.
   */
  highlighted?: boolean;
}

/**
 * One message of a `ChatThread`: its bubbles, spaced tight, with no chrome of its own. What can
 * be done with it (copy, edit, write again) is its bubbles' context menu.
 */
export function ChatMessage({
  author,
  highlighted = false,
  className,
  children,
  ...props
}: ChatMessageProps) {
  return (
    <article
      data-slot="chat-message"
      data-author={author}
      data-highlighted={highlighted || undefined}
      className={cn(
        'group/message flex min-w-0 flex-col rounded-xl outline-2 outline-transparent outline-offset-8 transition-[outline-color] duration-500',
        'data-[highlighted]:outline-ring/50',
        author === 'person' && 'items-end',
        className,
      )}
      {...props}
    >
      {/*
        Full width of the message: its bubbles size to their own text, up to most of the column.
        Shrunk to its content instead, a bubble's percentage width would squeeze it to a letter.
      */}
      <div className="flex min-w-0 flex-col gap-1 self-stretch">{children}</div>
    </article>
  );
}

export interface ChatBubbleProps extends React.ComponentProps<'div'> {
  /**
   * The message just sent: it rises out of the composer below, where it was written. Only that
   * one; the messages already in a thread stay still when it opens.
   */
  arriving?: boolean;
  /**
   * Written but not taken yet (sent while an answer is being written, waiting for its step to
   * end): outlined with dashes, in muted text.
   */
  pending?: boolean;
}

/**
 * What a person wrote, in a bubble of the primary on the end side: plain text, lines kept. It
 * sizes to its text, up to most of the column; the one just sent rises out of the composer.
 */
export function ChatBubble({
  arriving = false,
  pending = false,
  className,
  ...props
}: ChatBubbleProps) {
  return (
    <div
      data-slot="chat-bubble"
      data-pending={pending || undefined}
      className={cn(
        'max-w-bubble self-end whitespace-pre-wrap wrap-anywhere rounded-lg bg-primary px-4 py-2 text-base text-primary-foreground leading-relaxed',
        pending &&
          'border border-muted-foreground border-dashed bg-transparent text-muted-foreground',
        arriving && 'motion-safe:animate-bubble-from-composer',
        className,
      )}
      {...props}
    />
  );
}

/**
 * One bubble of the assistant's reply: flat and grey on the start side, sized to its content up
 * to most of the column. Markdown, pictures, code or a table; a wide one scrolls sideways.
 */
export function ChatReply({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="chat-reply"
      className={cn(
        'max-w-bubble self-start overflow-x-auto rounded-lg bg-muted px-4 py-2 text-foreground motion-safe:animate-bubble-in',
        className,
      )}
      {...props}
    />
  );
}
