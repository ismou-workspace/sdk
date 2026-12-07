import type * as React from 'react';
import { cn } from '../lib/cn.ts';

/**
 * Where an assistant floating over an app draws: its cards, then its composer or a bar, one
 * under the other, with room around them for their shadows. The dock draws its own bars in one;
 * the assistant's framed page draws in one too, so both stand at the same place.
 */
export function AssistantSurface({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="assistant-surface"
      className={cn('flex flex-col gap-2 p-3', className)}
      {...props}
    />
  );
}

export interface AssistantBarProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Before the text, where the composer's icon stands. */
  icon: React.ReactNode;
  /** One line: what the bar says. */
  children: React.ReactNode;
  /** After the text: a button. */
  action?: React.ReactNode;
  /** The whole bar is a link opening this address in a new tab. */
  href?: string;
}

const BAR_CLASS_NAME =
  'flex min-h-12 items-center gap-2 rounded-xl border bg-card p-2 text-sm shadow-lg';

/**
 * A bar standing where an assistant's composer would, of its look (a `ChatComposer` with
 * `layout="bar"`): an icon, one muted line, maybe a button ("Unable to reach Artemis" and a
 * retry, "Connect to ask Artemis" and a Connect button), or a link to the assistant.
 */
export function AssistantBar({
  icon,
  children,
  action,
  href,
  className,
  ...props
}: AssistantBarProps) {
  const content = (
    <>
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center text-primary [&_svg]:size-5"
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate text-muted-foreground group-hover/assistant-bar:text-foreground">
        {children}
      </span>
      {action}
    </>
  );
  if (href) {
    return (
      <a
        data-slot="assistant-bar"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(BAR_CLASS_NAME, 'group/assistant-bar outline-none focus-ring', className)}
      >
        {content}
      </a>
    );
  }
  return (
    <div data-slot="assistant-bar" className={cn(BAR_CLASS_NAME, className)} {...props}>
      {content}
    </div>
  );
}
