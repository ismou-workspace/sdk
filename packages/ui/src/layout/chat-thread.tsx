import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowDownIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Button } from '../components/button.tsx';
import { cn } from '../lib/cn.ts';

/** How close to the end still counts as being at the end (a line of text, roughly). */
const BOTTOM_TOLERANCE_PX = 48;

export interface ChatThreadProps {
  /** The messages, oldest first. */
  children: React.ReactNode;
  /** Under the messages, always in view: the `ChatComposer`. */
  composer: React.ReactNode;
  /**
   * Changing it scrolls to the end and follows it again, even if people had scrolled up: pass
   * the id of the message just sent.
   */
  followKey?: string;
  className?: string;
}

/**
 * A conversation filling its panel: the messages in a readable column, scrolling, and the
 * composer under them. While new text arrives at the end, the thread follows it, unless people
 * scrolled up to read; a button then brings them back to the latest message.
 */
export function ChatThread({ children, composer, followKey, className }: ChatThreadProps) {
  const t = useSharedMessages().ui.chatThread;
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  // Read in the resize observer: a ref, so following never waits for a render.
  const following = React.useRef(true);
  const [atEnd, setAtEnd] = React.useState(true);

  const scrollToEnd = React.useCallback((behavior: ScrollBehavior = 'auto') => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    following.current = true;
    setAtEnd(true);
    scroller.scrollTo({ top: scroller.scrollHeight, behavior });
  }, []);

  React.useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (following.current) scrollToEnd();
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [scrollToEnd]);

  // A new key is the signal itself: it scrolls to the end once more.
  React.useLayoutEffect(() => scrollToEnd(), [followKey, scrollToEnd]);

  const onScroll = () => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const distance = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    const end = distance <= BOTTOM_TOLERANCE_PX;
    following.current = end;
    setAtEnd(end);
  };

  return (
    <div data-slot="chat-thread" className={cn('flex h-full min-h-0 flex-col', className)}>
      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto">
        <div
          ref={contentRef}
          className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-(--frame-gutter) py-8"
        >
          {children}
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-3xl px-(--frame-gutter) pb-4">
        {!atEnd && (
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t.scrollToLatest}
            title={t.scrollToLatest}
            onClick={() => scrollToEnd('smooth')}
            className="-top-12 -translate-x-1/2 absolute left-1/2 rounded-full"
          >
            <ArrowDownIcon />
          </Button>
        )}
        {composer}
      </div>
    </div>
  );
}
