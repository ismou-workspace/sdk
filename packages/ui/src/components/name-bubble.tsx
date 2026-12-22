import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { ChatStatus } from './chat-activity.tsx';

export interface NameBubbleProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Who it names: an assistant, a conversation. */
  name: React.ReactNode;
  /** What they are doing now, under the name; none while idle. */
  status?: string;
}

interface Size {
  width: number;
  height: number;
}

/**
 * A small floating bubble naming an assistant, under its mascot. While a `status` is given, the
 * bubble grows to hold it under the name: its width and height glide from one size to the next,
 * and each new status fades in (no motion under reduced motion). The status fades out as the
 * bubble closes over it.
 */
export function NameBubble({ name, status, className, ...props }: NameBubbleProps) {
  const content = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState<Size>();
  // The last status, kept while it fades out.
  const last = React.useRef(status);
  if (status !== undefined) last.current = status;
  const shown = status !== undefined;

  // The bubble takes its content's size, set in pixels so CSS can glide between two of them.
  React.useLayoutEffect(() => {
    const element = content.current;
    if (!element || typeof ResizeObserver !== 'function') return;
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = element;
      setSize((current) =>
        current?.width === width && current.height === height ? current : { width, height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      data-slot="name-bubble"
      className={cn('w-fit rounded-2xl border border-border bg-panel shadow-sm', className)}
      {...props}
    >
      <div
        // Not animated to its first size: only from one size to another.
        className="flex justify-center overflow-hidden transition-[width,height] duration-300 ease-out motion-reduce:transition-none"
        style={size}
      >
        <div
          ref={content}
          className="relative flex h-fit w-max shrink-0 flex-col items-center px-3 py-0.5"
        >
          <span className="max-w-56 truncate font-semibold text-xs leading-5">{name}</span>
          <div
            data-slot="name-bubble-status"
            aria-hidden={shown ? undefined : true}
            // Out of the flow while there is none: the bubble is its name's size.
            className={cn(
              'max-w-56 transition-opacity duration-300 motion-reduce:transition-none',
              shown ? 'opacity-100' : 'pointer-events-none absolute top-full opacity-0',
            )}
          >
            {last.current !== undefined && (
              <ChatStatus
                key={last.current}
                aria-live="off"
                className="text-muted-foreground text-xs leading-4 motion-safe:animate-soft-in"
              >
                {last.current}
              </ChatStatus>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
