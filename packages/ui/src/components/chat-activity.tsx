import { CaretRightIcon, CheckIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { Collapsible as CollapsiblePrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Spinner } from './spinner.tsx';

export interface ChatActivityProps {
  /** What was done, in a few words ("Worked for 1m 32s", "Thought for 12s"); "Working 5s" meanwhile. */
  title: React.ReactNode;
  /** Still going on: the title shimmers and a spinner shows. */
  active?: boolean;
  /**
   * What it is doing now ("Searched “weather in Lyon”", "Thinking 3s"): a line under the title
   * while it goes on, folded.
   */
  current?: React.ReactNode;
  /** The steps, as `ChatActivityStep`s, shown when it is opened. */
  children: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/**
 * What an assistant did on its way to an answer (its reasoning, the tools it ran), folded into
 * one quiet line people may open; while it goes on, what it is doing shows under the line.
 */
export function ChatActivity({
  title,
  active = false,
  current,
  children,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: ChatActivityProps) {
  return (
    <CollapsiblePrimitive.Root
      data-slot="chat-activity"
      data-active={active || undefined}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      className={cn('group/activity flex flex-col gap-3', className)}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <CollapsiblePrimitive.Trigger className="flex w-fit max-w-full items-center gap-1.5 rounded-sm text-muted-foreground text-sm outline-none hover:text-foreground focus-ring">
          {active && <Spinner className="size-3.5" />}
          <span className={cn('truncate tabular-nums', active && 'animate-pulse')}>{title}</span>
          <CaretRightIcon
            aria-hidden
            className="size-3.5 shrink-0 transition-transform group-data-[state=open]/activity:rotate-90"
          />
        </CollapsiblePrimitive.Trigger>
        {active && current && (
          // Under the title, past the spinner; opened, the steps tell it.
          <p
            data-slot="chat-activity-current"
            className="truncate pl-5 text-muted-foreground text-sm tabular-nums group-data-[state=open]/activity:hidden"
          >
            {current}
          </p>
        )}
      </div>
      <CollapsiblePrimitive.Content className="flex flex-col gap-3 border-l pl-4">
        {children}
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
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

/** One step of a `ChatActivity`. */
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
