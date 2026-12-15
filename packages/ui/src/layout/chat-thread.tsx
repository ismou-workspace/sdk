import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowDownIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { Button } from '../components/button.tsx';
import { cn } from '../lib/cn.ts';
import { Stack } from './stack.tsx';
import { useStickToBottom } from './use-stick-to-bottom.ts';

export interface ChatThreadProps {
  /** The messages, oldest first. */
  children?: React.ReactNode;
  /**
   * Sticky at the top of the messages, over a gradient the messages fade into (a conversation's
   * header: who answers). Not shown before the first message, where the `intro` stands.
   */
  header?: React.ReactNode;
  /** Under the messages, always in view: the `ChatComposer`. */
  composer: React.ReactNode;
  /**
   * Changing it scrolls to the end, smoothly, and follows it again, even if people had scrolled
   * up: pass the id of the message just sent.
   */
  followKey?: string;
  /**
   * A conversation not started yet: what welcomes people (the assistant's mascot), shown in place
   * of the messages with the composer right under it, both a third of the way down the panel,
   * where the eye finds them centered. Leave it out once there are messages.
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
 * composer under them. The thread stays at its end while text arrives, unless people scrolled up
 * to read; a soft button then brings them back to the latest message. Before the first message,
 * its `intro` and the composer stand together a little above the middle of the panel.
 */
export function ChatThread({
  children,
  header,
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
        className={cn('scrollbar-quiet flex h-full min-h-0 flex-col overflow-y-auto', className)}
      >
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-(--frame-gutter) py-8">
          {/* Twice the room below as above: what sits at the exact middle looks low. */}
          <div className="grow" />
          <div className="flex flex-col gap-6">
            <div className="flex flex-col items-center gap-4 text-center">{intro}</div>
            {composer}
            {introFooter}
          </div>
          <div className="grow-2" />
        </div>
      </div>
    );
  }
  return (
    <ChatConversation
      composer={composer}
      header={header}
      followKey={followKey}
      note={note}
      className={className}
    >
      {children}
    </ChatConversation>
  );
}

/** The thread once it has messages: they scroll, the composer stays under them. */
function ChatConversation({
  children,
  header,
  composer,
  followKey,
  note,
  className,
}: Omit<ChatThreadProps, 'intro' | 'introFooter'>) {
  const t = useSharedMessages().ui.chatThread;
  const { scrollRef, contentRef, atEnd, onScroll, scrollToLatest } = useStickToBottom(followKey);

  return (
    <div data-slot="chat-thread" className={cn('flex h-full min-h-0 flex-col', className)}>
      <div
        ref={scrollRef}
        data-slot="chat-thread-scroller"
        onScroll={onScroll}
        className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto"
      >
        {/*
          One thread: its header sticks to the top, its composer to the bottom, and the messages
          slide under both, fading out in their panel-coloured gradients. Growing (a composer taller
          as text is typed, a streaming answer), it is followed by `useStickToBottom`.
        */}
        <div ref={contentRef} className="flex min-h-full flex-col">
          {header && (
            <div
              data-slot="chat-thread-header"
              className="sticky top-0 z-10 bg-gradient-to-b from-panel from-60% to-transparent"
            >
              <div className="mx-auto w-full max-w-3xl px-(--frame-gutter) pt-6 pb-10">
                {header}
              </div>
            </div>
          )}
          <div className="mx-auto flex w-full max-w-3xl grow flex-col gap-8 px-(--frame-gutter) pt-4 pb-8">
            {children}
          </div>
          <div
            data-slot="chat-thread-composer"
            className="sticky bottom-0 z-10 bg-gradient-to-t from-panel from-60% to-transparent"
          >
            <div className="relative mx-auto w-full max-w-3xl px-(--frame-gutter) pt-10 pb-4">
              {!atEnd && (
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t.scrollToLatest}
                  title={t.scrollToLatest}
                  onClick={scrollToLatest}
                  className="-top-12 -translate-x-1/2 absolute left-1/2 rounded-full motion-safe:animate-soft-in"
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
        </div>
      </div>
    </div>
  );
}
