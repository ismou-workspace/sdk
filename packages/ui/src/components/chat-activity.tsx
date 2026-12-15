import { CheckIcon, WarningCircleIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Spinner } from './spinner.tsx';

export interface ChatStatusProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** A small mark before the label: the assistant's mascot, bobbing while it works. */
  icon?: React.ReactNode;
  /** What the assistant is doing now ("Searched “weather in Lyon”"), shimmering while it goes on. */
  children: React.ReactNode;
}

/**
 * The one line under an assistant's latest bubble while its answer goes on: its mark, and the
 * step it is on, its text swept by a light band (still under reduced motion).
 */
export function ChatStatus({ icon, children, className, ...props }: ChatStatusProps) {
  return (
    <div
      role="status"
      data-slot="chat-status"
      className={cn('flex min-w-0 items-center gap-2 text-sm', className)}
      {...props}
    >
      {icon && (
        <span
          data-slot="chat-status-icon"
          className="flex shrink-0 motion-safe:animate-status-bounce"
        >
          {icon}
        </span>
      )}
      <span className="text-shimmer min-w-0 truncate">{children}</span>
    </div>
  );
}

export interface ChatTypingProps {
  /** Said to people who can't see the dots: "Thinking…". */
  label: string;
}

/**
 * The assistant's bubble before its first words: three dots rising in turn, in the bubble's grey.
 * The first text replaces it in the same bubble.
 */
export function ChatTyping({ label }: ChatTypingProps) {
  return (
    <span
      role="status"
      aria-label={label}
      data-slot="chat-typing"
      className="flex h-5 items-center gap-1"
    >
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          aria-hidden
          className="size-1.5 rounded-full bg-muted-foreground motion-safe:animate-typing-dot"
          style={{ animationDelay: `${dot * 0.15}s` }}
        />
      ))}
    </span>
  );
}

export interface ChatActivityStepProps {
  /** A Phosphor icon of what kind of step it is (a globe for a search, a terminal…). */
  icon: React.ReactNode;
  /** What it did, on one line ("Searched “weather in Lyon”"). */
  title: React.ReactNode;
  /** Running shows a spinner, failed a warning, done a check; none for a thought. */
  status?: 'running' | 'done' | 'failed';
  /** What came of it (a thought's text, a command's output, the sources found). */
  children?: React.ReactNode;
}

const STATUS_ICONS = {
  running: <Spinner className="size-3.5" />,
  done: <CheckIcon aria-hidden className="size-3.5 text-muted-foreground" />,
  failed: <WarningCircleIcon aria-hidden className="size-3.5 text-danger" />,
} as const;

/** One step of an answer's steps, listed in a dialog. */
export function ChatActivityStep({ icon, title, status, children }: ChatActivityStepProps) {
  return (
    <div
      data-slot="chat-activity-step"
      data-status={status}
      className="flex min-w-0 flex-col gap-2"
    >
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span aria-hidden className="flex shrink-0 text-muted-foreground [&_svg]:size-4">
          {icon}
        </span>
        <span className="min-w-0 truncate">{title}</span>
        {status && STATUS_ICONS[status]}
      </div>
      {children && (
        <div className="min-w-0 pl-6 text-muted-foreground text-sm leading-relaxed">{children}</div>
      )}
    </div>
  );
}
