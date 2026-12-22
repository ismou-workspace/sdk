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

/**
 * The steps of an answer along a timeline, listed in a dialog: when each began before it, a line
 * joining their marks, what it took at its end. Holds `ChatActivityStep`s.
 */
export function ChatActivity({ className, ...props }: React.ComponentProps<'ol'>) {
  return (
    <ol
      data-slot="chat-activity"
      // The times' column is as wide as the widest of them, the same on every step.
      className={cn('grid grid-cols-[auto_auto_minmax(0,1fr)]', className)}
      {...props}
    />
  );
}

export interface ChatActivityStepProps {
  /** A Phosphor icon of what kind of step it is (a globe for a search, a terminal…). */
  icon: React.ReactNode;
  /** What it did, on one line ("Searched “weather in Lyon”"); none for a bubble. */
  title?: React.ReactNode;
  /** Running shows a spinner, failed a warning, done a check; none for a thought. */
  status?: 'running' | 'done' | 'failed';
  /** When it began, before its mark ("420 ms" after the message). */
  at?: React.ReactNode;
  /** What it took, muted at the end of its first line ("1,830 ms"). */
  duration?: React.ReactNode;
  /**
   * What came of it (a thought's text, a command's output, the sources found); without a title,
   * the step itself: a bubble of the answer or of the person.
   */
  children?: React.ReactNode;
}

const STATUS_ICONS = {
  running: <Spinner className="size-3.5" />,
  done: <CheckIcon aria-hidden className="size-3.5 text-muted-foreground" />,
  failed: <WarningCircleIcon aria-hidden className="size-3.5 text-danger" />,
} as const;

const DURATION_CLASS_NAME = 'ml-auto shrink-0 text-muted-foreground text-xs leading-5 tabular-nums';

/** One step of an answer's `ChatActivity`. */
export function ChatActivityStep({
  icon,
  title,
  status,
  at,
  duration,
  children,
}: ChatActivityStepProps) {
  const titled = title !== undefined;
  // A bubble's first line starts lower, under its padding: its time, mark and duration with it.
  const offset = !titled && 'pt-2';
  return (
    <li
      data-slot="chat-activity-step"
      data-status={status}
      className="group/step col-span-3 grid grid-cols-subgrid"
    >
      <span
        data-slot="chat-activity-at"
        className={cn('text-right text-muted-foreground text-xs leading-5 tabular-nums', offset)}
      >
        {at}
      </span>
      <span aria-hidden className={cn('mx-2.5 flex flex-col items-center', offset)}>
        <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4">
          {icon}
        </span>
        <span className="my-1 w-px flex-1 bg-border group-last/step:hidden" />
      </span>
      <div className="flex min-w-0 flex-col gap-2 pb-4 group-last/step:pb-0">
        {titled ? (
          <>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="min-w-0 truncate">{title}</span>
              {status && STATUS_ICONS[status]}
              {duration && <span className={DURATION_CLASS_NAME}>{duration}</span>}
            </div>
            {children && (
              <div className="min-w-0 text-muted-foreground text-sm leading-relaxed">
                {children}
              </div>
            )}
          </>
        ) : (
          <div className="flex min-w-0 items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">{children}</div>
            {duration && <span className={cn(DURATION_CLASS_NAME, 'pt-2')}>{duration}</span>}
          </div>
        )}
      </div>
    </li>
  );
}
