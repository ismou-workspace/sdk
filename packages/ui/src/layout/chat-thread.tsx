import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowDownIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Button } from '../components/button.tsx';
import { cn } from '../lib/cn.ts';
import { Stack } from './stack.tsx';

/** How close to the end still counts as being at the end (a line of text, roughly). */
const BOTTOM_TOLERANCE_PX = 48;

export interface ChatThreadProps {
  /** The messages, oldest first. */
  children?: React.ReactNode;
  /** Under the messages, always in view: the `ChatComposer`. */
  composer: React.ReactNode;
  /**
   * Changing it scrolls to the end and follows it again, even if people had scrolled up: pass
   * the id of the message just sent.
   */
  followKey?: string;
  /**
   * A conversation not started yet: what welcomes people (the assistant's mascot), shown in place
   * of the messages with the composer right under it, both a little above the middle of the panel,
   * where the eye finds it centered. Leave it out once there are messages.
   */
  intro?: React.ReactNode;
  /**
   * With the `intro`: what goes on under the composer (a project's conversations and files), the
   * panel scrolling when it is long.
   */
  introFooter?: React.ReactNode;
  /**
   * Once there are messages: a quiet note under the composer, about the conversation (an
   * `InlineNote`: that it grew long).
   */
  note?: React.ReactNode;
  className?: string;
}

/**
 * A conversation filling its panel: the messages in a readable column, scrolling, and the
 * composer under them. While new text arrives at the end, the thread follows it, unless people
 * scrolled up to read; a button then brings them back to the latest message. Before the first
 * message, its `intro` and the composer stand together a little above the middle of the panel.
 */
export function ChatThread({
  children,
  composer,
  followKey,
  intro,
  introFooter,
  note,
  className,
}: ChatThreadProps) {
  if (intro !== undefined) {
    return (
      <div
        data-slot="chat-thread"
        data-empty=""
        className={cn('flex h-full min-h-0 flex-col overflow-y-auto', className)}
      >
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-(--frame-gutter) py-8">
          {/* Twice the room below as above: what sits at the exact middle looks low. */}
          <div className="grow" />
          <div className="flex flex-col gap-6">
            <div className="flex flex-col items-center gap-3 text-center">{intro}</div>
            {composer}
            {introFooter}
          </div>
          <div className="grow-2" />
        </div>
      </div>
    );
  }
  return (
    <ChatConversation composer={composer} followKey={followKey} note={note} className={className}>
      {children}
    </ChatConversation>
  );
}

/** The thread once it has messages: they scroll, the composer stays under them. */
function ChatConversation({
  children,
  composer,
  followKey,
  note,
  className,
}: Omit<ChatThreadProps, 'intro' | 'introFooter'>) {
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
        <Stack gap="xs">
          {composer}
          {note}
        </Stack>
      </div>
    </div>
  );
}
